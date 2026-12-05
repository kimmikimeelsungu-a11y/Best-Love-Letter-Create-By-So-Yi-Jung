/**
 * Procedural Web Audio API romantic music-box & warm pad waltz synthesizer.
 * Zero external audio files — starts strictly on explicit user interaction.
 */

const NOTE_FREQ: Record<string, number> = {
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
  Bb5: 932.33,
  C6: 1046.5,
};

interface WaltzMeasure {
  pad: string[];
  melody: Array<string | null>; // 6 eighth-note slots in 3/4 waltz time
}

// Dreamy 8-bar romantic waltz progression in F major
const WALTZ_PROGRESSION: WaltzMeasure[] = [
  { pad: ['F4', 'A4', 'C5', 'E5'], melody: ['C5', 'A4', 'F5', 'E5', 'C5', 'A4'] },
  { pad: ['D4', 'A4', 'C5', 'F5'], melody: ['D5', 'A4', 'F5', 'G5', 'F5', 'E5'] },
  { pad: ['Bb3', 'F4', 'A4', 'D5'], melody: ['D5', 'Bb4', 'F5', 'D5', 'C5', 'Bb4'] },
  { pad: ['C4', 'G4', 'A4', 'E5'], melody: ['C5', 'E5', 'G5', 'E5', 'D5', 'C5'] },
  { pad: ['A3', 'E4', 'G4', 'C5'], melody: ['E5', 'C5', 'A5', 'G5', 'E5', 'C5'] },
  { pad: ['D4', 'F4', 'A4', 'C5'], melody: ['F5', 'D5', 'A5', 'G5', 'F5', 'D5'] },
  { pad: ['G3', 'D4', 'F4', 'A4'], melody: ['D5', 'F5', 'A5', 'G5', 'F5', 'E5'] },
  { pad: ['C4', 'F4', 'G4', 'E5'], melody: ['G5', 'E5', 'C5', 'D5', 'E5', null] },
];

export class RomanticAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private timerId: number | null = null;
  private measureIndex = 0;
  private stepIndex = 0;
  private playing = false;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.26;
      master.connect(ctx.destination);

      // Gentle dreamy echo/shimmer loop
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.34;
      const fb = ctx.createGain();
      fb.gain.value = 0.28;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2400;

      delay.connect(filter);
      filter.connect(fb);
      fb.connect(delay);
      filter.connect(master);

      this.ctx = ctx;
      this.masterGain = master;
      this.delayNode = delay;
      this.delayFeedback = fb;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playMusicBoxNote(freq: number, startTime: number, duration = 1.65, volume = 0.17): void {
    if (!this.ctx || !this.masterGain || !this.delayNode) return;
    const ctx = this.ctx;

    // Pure crystalline bell tone + gentle harmonic overtone
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.14, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.4);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);

    gain.connect(this.masterGain);
    gain.connect(this.delayNode);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.05);
    osc2.stop(startTime + duration + 0.05);
  }

  private playWarmPadChord(notes: string[], startTime: number, duration = 2.6): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const chordGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1150;

    chordGain.gain.setValueAtTime(0.0001, startTime);
    chordGain.gain.linearRampToValueAtTime(0.055, startTime + 0.55);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    chordGain.connect(filter);
    filter.connect(this.masterGain);

    for (const name of notes) {
      const f = NOTE_FREQ[name];
      if (!f) continue;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.5, startTime);
      osc.connect(chordGain);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.08);
    }
  }

  private scheduleTick(): void {
    if (!this.playing || !this.ctx) return;
    const measure = WALTZ_PROGRESSION[this.measureIndex];
    const now = this.ctx.currentTime + 0.03;

    if (this.stepIndex === 0) {
      this.playWarmPadChord(measure.pad, now, 2.7);
    }

    const noteName = measure.melody[this.stepIndex];
    if (noteName && NOTE_FREQ[noteName]) {
      const accent = this.stepIndex === 0 ? 0.2 : this.stepIndex === 2 ? 0.16 : 0.125;
      this.playMusicBoxNote(NOTE_FREQ[noteName], now, 1.55, accent);
    }

    this.stepIndex += 1;
    if (this.stepIndex >= measure.melody.length) {
      this.stepIndex = 0;
      this.measureIndex = (this.measureIndex + 1) % WALTZ_PROGRESSION.length;
    }
  }

  public start(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playing) return;
    this.playing = true;
    this.scheduleTick();
    // 3/4 dreamy waltz tempo (~420ms per eighth note)
    this.timerId = window.setInterval(() => this.scheduleTick(), 420);
  }

  public pause(): void {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.26, this.ctx.currentTime, 0.06);
    }
  }

  /** Playful tiny chime when the proposal card dodges NO (only if visitor enabled audio). */
  public playDodgeChime(): void {
    if (!this.playing || this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.11);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Joyful sparkling harp glissando when visitor says YES (only if visitor enabled audio). */
  public playCelebrationChime(): void {
    if (!this.playing || this.muted || !this.ctx) return;
    const notes = ['F4', 'A4', 'C5', 'E5', 'F5', 'A5', 'C6'];
    const base = this.ctx.currentTime + 0.02;
    notes.forEach((n, idx) => {
      const f = NOTE_FREQ[n];
      if (f) this.playMusicBoxNote(f, base + idx * 0.075, 2.0, 0.19);
    });
  }

  /** Soft sparkling triad chime when a scratch photo memory finishes revealing. */
  public playRevealChime(): void {
    if (!this.playing || this.muted || !this.ctx) return;
    const notes = ['C5', 'E5', 'A5', 'C6'];
    const base = this.ctx.currentTime + 0.01;
    notes.forEach((n, idx) => {
      const f = NOTE_FREQ[n];
      if (f) this.playMusicBoxNote(f, base + idx * 0.055, 1.4, 0.14);
    });
  }

  /** Warm dreamy harp swell when Lisa opens the sealed love letter envelope. */
  public playLetterOpenChime(): void {
    if (!this.playing || this.muted || !this.ctx) return;
    const notes = ['D4', 'F4', 'A4', 'C5', 'E5', 'G5', 'A5'];
    const base = this.ctx.currentTime + 0.02;
    notes.forEach((n, idx) => {
      const f = NOTE_FREQ[n];
      if (f) this.playMusicBoxNote(f, base + idx * 0.095, 2.2, 0.15);
    });
  }

  public dispose(): void {
    this.pause();
    if (this.delayFeedback) this.delayFeedback.disconnect();
    if (this.delayNode) this.delayNode.disconnect();
    if (this.masterGain) this.masterGain.disconnect();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
