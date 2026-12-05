import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RomanticWorld3D } from './components/RomanticWorld3D';
import { ProposalCard } from './components/ProposalCard';
import { YesTransitionScreen } from './components/YesTransitionScreen';
import { ScratchSurprisePage } from './components/ScratchSurprisePage';
import { LoveLetterPage } from './components/LoveLetterPage';
import { FinalCelebrationScreen } from './components/FinalCelebrationScreen';
import { FallingRosePetals } from './components/FallingRosePetals';
import { CreatorCredit } from './components/CreatorCredit';
import { LoadingScreen } from './components/LoadingScreen';
import { MusicControlDock } from './components/MusicControlDock';
import { FloatingLoveMessages } from './components/FloatingLoveMessages';
import { LoveCursor } from './components/LoveCursor';
import {
  ParticleEffectsOverlay,
  type ParticleOverlayHandle,
} from './components/ParticleEffectsOverlay';
import { ISU_RAAT_PHOTOS } from './data/isuRaatPhotos';
import { ALL_REVEALED_DELAY_MS, GALLERY_FADE_LEAD_MS } from './data/loveLetterContent';
import { getRemainingCountdownSeconds, shouldStartLetterCountdown } from './utils/loveLetterFlow';
import { RomanticAudioEngine } from './utils/romanticAudio';
import {
  clampOffsetToViewport,
  computeNextEscape,
  type EscapeDirection,
  type EscapeOffset,
  type TeddyMood,
} from './utils/runaway';

function shouldSkipIntro(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

const BOOP_QUOTES = [
  'Hehe, that tickles! 💗',
  'Sending you a big plush hug! 🧸',
  'Say YES and I get extra hugs! ✨',
  'My heart beats just for you 💕',
];

const STATIC_SHIFT = { x: 0, y: 0 };

type AppView = 'proposal' | 'yes-transition' | 'scratch-gallery' | 'love-letter' | 'final-screen';

export default function App() {
  const skipIntro = shouldSkipIntro();
  const [loading, setLoading] = useState(!skipIntro);
  const [loadProgress, setLoadProgress] = useState(skipIntro ? 1 : 0.12);
  const [view, setView] = useState<AppView>('proposal');
  const [revealedSerials, setRevealedSerials] = useState<Set<number>>(() => new Set());
  const [autoTransitionedToLetter, setAutoTransitionedToLetter] = useState(false);
  const [letterCountdownSec, setLetterCountdownSec] = useState<number | null>(null);
  const [isFadingToLetter, setIsFadingToLetter] = useState(false);
  const accepted = view !== 'proposal';

  // Runaway state for ONLY the NO button (proposal card stays completely still in center)
  const [noEscaped, setNoEscaped] = useState(false);
  const [noOrigin, setNoOrigin] = useState<EscapeOffset>({ x: 0, y: 0 });
  const [noOffset, setNoOffset] = useState<EscapeOffset>({ x: 0, y: 0 });
  const [noTilt, setNoTilt] = useState(0);
  const [escapeCount, setEscapeCount] = useState(0);
  const [escapeDirection, setEscapeDirection] = useState<EscapeDirection | 'center'>('center');
  const [reactionText, setReactionText] = useState<string | null>(null);
  const [teddyMood, setTeddyMood] = useState<TeddyMood>('idle');
  const [speedBoostToken, setSpeedBoostToken] = useState(0);
  const [burstToken, setBurstToken] = useState(0);

  // Music state (starts strictly OFF until user clicks play)
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);

  const cardRef = useRef<HTMLElement | null>(null);
  const yesButtonRef = useRef<HTMLButtonElement | null>(null);
  const floatingNoRef = useRef<HTMLButtonElement | null>(null);
  const lastFloatingTriggerRef = useRef<number>(0);
  const particlesRef = useRef<ParticleOverlayHandle | null>(null);
  const audioRef = useRef<RomanticAudioEngine | null>(null);
  const recentDirectionsRef = useRef<EscapeDirection[]>([]);
  const noOffsetRef = useRef<EscapeOffset>({ x: 0, y: 0 });
  const noSizeRef = useRef<{ w: number; h: number }>({ w: 126, h: 46 });
  const moodTimerRef = useRef<number | null>(null);
  const tiltTimerRef = useRef<number | null>(null);
  const boopIndexRef = useRef(0);

  // Keep noOffsetRef synced for rapid consecutive escapes
  noOffsetRef.current = noOffset;

  // Romantic loading screen progression
  useEffect(() => {
    if (skipIntro) return;
    const t1 = window.setTimeout(() => setLoadProgress(0.45), 180);
    const t2 = window.setTimeout(() => setLoadProgress(0.82), 540);
    const t3 = window.setTimeout(() => setLoadProgress(1.0), 920);
    const t4 = window.setTimeout(() => setLoading(false), 1220);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [skipIntro]);

  // Clean up audio engine & timers on unmount
  useEffect(() => {
    return () => {
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      if (tiltTimerRef.current) window.clearTimeout(tiltTimerRef.current);
      audioRef.current?.dispose();
    };
  }, []);

  // Exact 3-second automatic transition to the Love Letter Page ONLY after ALL uploaded photos are revealed
  useEffect(() => {
    const canStart = shouldStartLetterCountdown({
      isOnScratchGallery: view === 'scratch-gallery',
      revealedCount: revealedSerials.size,
      totalCount: ISU_RAAT_PHOTOS.length,
      alreadyAutoTransitioned: autoTransitionedToLetter,
    });

    if (!canStart) {
      setLetterCountdownSec(null);
      setIsFadingToLetter(false);
      return;
    }

    const startedAt = performance.now();
    setLetterCountdownSec(getRemainingCountdownSeconds(0, ALL_REVEALED_DELAY_MS));
    setIsFadingToLetter(false);

    const tickInterval = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const rem = getRemainingCountdownSeconds(elapsed, ALL_REVEALED_DELAY_MS);
      setLetterCountdownSec(rem > 0 ? rem : 1);
    }, 200);

    // Begin gentle gallery fade-out + dreamy rising pink hearts veil near end of the 3-second beat
    const fadeLeadDelay = Math.max(0, ALL_REVEALED_DELAY_MS - GALLERY_FADE_LEAD_MS);
    const fadeTimer = window.setTimeout(() => {
      setIsFadingToLetter(true);
      setBurstToken((t) => t + 1);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      particlesRef.current?.spawnBurst(vw * 0.25, vh * 0.68, 14);
      particlesRef.current?.spawnBurst(vw * 0.5, vh * 0.55, 18);
      particlesRef.current?.spawnBurst(vw * 0.75, vh * 0.68, 14);
    }, fadeLeadDelay);

    // Navigate automatically at exact 3000ms
    const navTimer = window.setTimeout(() => {
      window.clearInterval(tickInterval);
      setAutoTransitionedToLetter(true);
      setIsFadingToLetter(false);
      setLetterCountdownSec(null);
      setView('love-letter');
      particlesRef.current?.launchCelebration();
    }, ALL_REVEALED_DELAY_MS);

    return () => {
      window.clearInterval(tickInterval);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(navTimer);
    };
  }, [autoTransitionedToLetter, revealedSerials.size, view]);

  // Re-clamp floating NO button strictly inside viewport whenever window resizes or rotates
  useEffect(() => {
    const handleResize = () => {
      if (accepted || !noEscaped) return;
      const btn = floatingNoRef.current;
      const bw = btn?.offsetWidth || noSizeRef.current.w;
      const bh = btn?.offsetHeight || noSizeRef.current.h;
      const isMobile = window.innerWidth <= 767;
      const clamped = clampOffsetToViewport(noOffsetRef.current, {
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        cardWidth: bw,
        cardHeight: bh,
        padding: isMobile ? 14 : 36,
        topPadding: isMobile ? 44 : 54,
        bottomPadding: isMobile ? 74 : 88,
      });
      if (clamped.x !== noOffsetRef.current.x || clamped.y !== noOffsetRef.current.y) {
        noOffsetRef.current = clamped;
        setNoOffset(clamped);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [accepted, noEscaped]);

  const scheduleMoodReset = useCallback((ms = 1400) => {
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => {
      setTeddyMood((prev) => (prev === 'celebrating' ? 'celebrating' : 'idle'));
    }, ms);
  }, []);

  // Runaway escape handler moving ONLY the NO button across all 8 directions of the viewport
  const handleNoEscape = useCallback(
    (pointerX?: number, pointerY?: number, originRect?: DOMRect) => {
      if (accepted) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const bw = Math.round(originRect?.width || floatingNoRef.current?.offsetWidth || noSizeRef.current.w);
      const bh = Math.round(originRect?.height || floatingNoRef.current?.offsetHeight || noSizeRef.current.h);
      noSizeRef.current = { w: bw, h: bh };

      let currentOffset = noOffsetRef.current;
      if (!noEscaped && originRect) {
        const startOffset = {
          x: Math.round(originRect.left - (vw - bw) / 2),
          y: Math.round(originRect.top - (vh - bh) / 2),
        };
        setNoOrigin(startOffset);
        currentOffset = startOffset;
      }

      const cardRect = cardRef.current?.getBoundingClientRect();
      const yesRect = yesButtonRef.current?.getBoundingClientRect();
      const hasRoomOutsideCard =
        cardRect && vw - cardRect.width > bw * 2 + 96 && vh - cardRect.height > bh * 2 + 160;
      const protectedRect = hasRoomOutsideCard ? cardRect : yesRect;
      const avoidRect = protectedRect
        ? {
            left: protectedRect.left,
            top: protectedRect.top,
            right: protectedRect.right,
            bottom: protectedRect.bottom,
          }
        : null;

      const isMobile = vw <= 767;
      const nextAttempt = escapeCount + 1;
      const res = computeNextEscape({
        bounds: {
          viewportWidth: vw,
          viewportHeight: vh,
          cardWidth: bw,
          cardHeight: bh,
          padding: isMobile ? 14 : 36,
          topPadding: isMobile ? 44 : 54,
          bottomPadding: isMobile ? 74 : 88,
        },
        current: currentOffset,
        attemptCount: nextAttempt - 1,
        recentDirections: recentDirectionsRef.current,
        pointer:
          typeof pointerX === 'number' && typeof pointerY === 'number'
            ? { x: pointerX, y: pointerY }
            : null,
        avoidRect,
      });

      recentDirectionsRef.current = [...recentDirectionsRef.current.slice(-7), res.direction];
      noOffsetRef.current = { x: res.x, y: res.y };

      setNoEscaped(true);
      setNoOffset({ x: res.x, y: res.y });
      setNoTilt(Number((res.tilt * 2.1).toFixed(2)));
      setEscapeCount(nextAttempt);
      setEscapeDirection(res.direction);
      setReactionText(res.reaction);
      setTeddyMood(res.teddyMood);
      setSpeedBoostToken((t) => t + 1);

      // Gentle burst of cheeky hearts where the cursor tried to click NO
      if (typeof pointerX === 'number' && typeof pointerY === 'number') {
        particlesRef.current?.spawnBurst(pointerX, pointerY, 8);
      }

      audioRef.current?.playDodgeChime();

      if (tiltTimerRef.current) window.clearTimeout(tiltTimerRef.current);
      tiltTimerRef.current = window.setTimeout(() => {
        setNoTilt(0);
      }, 420);

      scheduleMoodReset(1650);
    },
    [accepted, escapeCount, noEscaped, scheduleMoodReset],
  );

  const fireFloatingNoEscape = useCallback(
    (pointerX?: number, pointerY?: number) => {
      const now = performance.now();
      if (now - lastFloatingTriggerRef.current < 55) return;
      lastFloatingTriggerRef.current = now;
      handleNoEscape(pointerX, pointerY);
    },
    [handleNoEscape],
  );

  // YES button -> cinematic transition screen -> Scratch Photo Surprise page
  const handleYesClick = useCallback((clientX: number, clientY: number) => {
    setView('yes-transition');
    setNoEscaped(false);
    setNoOffset({ x: 0, y: 0 });
    noOffsetRef.current = { x: 0, y: 0 };
    setNoTilt(0);
    setEscapeDirection('center');
    setTeddyMood('celebrating');
    setBurstToken((t) => t + 1);
    particlesRef.current?.spawnBurst(clientX, clientY, 22);
    particlesRef.current?.launchCelebration();
    audioRef.current?.playCelebrationChime();
  }, []);

  const handleEnterScratchGallery = useCallback(() => {
    setView((prev) => (prev === 'yes-transition' ? 'scratch-gallery' : prev));
  }, []);

  const handleRevealMemory = useCallback((serial: number, rect: DOMRect | null) => {
    setRevealedSerials((prev) => {
      if (prev.has(serial)) return prev;
      const next = new Set(prev);
      next.add(serial);

      if (next.size === ISU_RAAT_PHOTOS.length) {
        // Grand celebration burst when every single memory of Isu Raat is uncovered!
        setBurstToken((t) => t + 1);
        particlesRef.current?.launchCelebration();
        audioRef.current?.playCelebrationChime();
      } else {
        audioRef.current?.playRevealChime();
      }
      return next;
    });

    if (rect) {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      particlesRef.current?.spawnBurst(cx, cy, 18);
    }
  }, []);

  const handleScratchSparkle = useCallback((clientX: number, clientY: number) => {
    particlesRef.current?.spawnScratchSparkle(clientX, clientY);
  }, []);

  const handleMoreHearts = useCallback(() => {
    setBurstToken((t) => t + 1);
    particlesRef.current?.launchCelebration();
    audioRef.current?.playCelebrationChime();
  }, []);

  const handleOpenLoveLetter = useCallback(() => {
    setAutoTransitionedToLetter(true);
    setIsFadingToLetter(false);
    setLetterCountdownSec(null);
    setView('love-letter');
    setBurstToken((t) => t + 1);
    audioRef.current?.playRevealChime();
  }, []);

  const handleEnvelopeOpen = useCallback((clientX: number, clientY: number) => {
    setBurstToken((t) => t + 1);
    particlesRef.current?.spawnBurst(clientX, clientY, 24);
    particlesRef.current?.spawnBurst(window.innerWidth * 0.32, Math.max(120, clientY - 40), 10);
    particlesRef.current?.spawnBurst(window.innerWidth * 0.68, Math.max(120, clientY - 40), 10);
    audioRef.current?.playLetterOpenChime();
  }, []);

  const handleBackToGallery = useCallback(() => {
    setIsFadingToLetter(false);
    setLetterCountdownSec(null);
    setView('scratch-gallery');
  }, []);

  const handleContinueToFinal = useCallback(() => {
    setView('final-screen');
    setTeddyMood('celebrating');
    setBurstToken((t) => t + 1);
    particlesRef.current?.launchCelebration();
    audioRef.current?.playCelebrationChime();
  }, []);

  const handleBackToProposal = useCallback(() => {
    setIsFadingToLetter(false);
    setLetterCountdownSec(null);
    setView('proposal');
    setNoEscaped(false);
    setNoOffset({ x: 0, y: 0 });
    noOffsetRef.current = { x: 0, y: 0 };
    setNoTilt(0);
    setEscapeCount(0);
    setEscapeDirection('center');
    recentDirectionsRef.current = [];
    setReactionText(null);
    setTeddyMood('idle');
  }, []);

  const handleReplayFromStart = useCallback(() => {
    setRevealedSerials(new Set());
    setAutoTransitionedToLetter(false);
    setLetterCountdownSec(null);
    setIsFadingToLetter(false);
    handleBackToProposal();
  }, [handleBackToProposal]);

  const handleYesHoverChange = useCallback((hovering: boolean) => {
    setTeddyMood((prev) => {
      if (prev === 'celebrating') return 'celebrating';
      return hovering ? 'hoverYes' : 'idle';
    });
  }, []);

  const handleTeddyBoop = useCallback(
    (clientX: number, clientY: number) => {
      particlesRef.current?.spawnBurst(clientX, clientY, 14);
      if (!accepted) {
        const quote = BOOP_QUOTES[boopIndexRef.current % BOOP_QUOTES.length];
        boopIndexRef.current += 1;
        setReactionText(quote);
        setTeddyMood('boop');
        scheduleMoodReset(1200);
      }
    },
    [accepted, scheduleMoodReset],
  );

  // Floating heart animations when clicking anywhere on the viewport
  const handleGlobalClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    particlesRef.current?.spawnBurst(e.clientX, e.clientY, 11);
  }, []);

  const handleTrailPoint = useCallback((x: number, y: number) => {
    particlesRef.current?.spawnTrail(x, y);
  }, []);

  const handleTouchBurst = useCallback((x: number, y: number) => {
    particlesRef.current?.spawnBurst(x, y, 10);
  }, []);

  // Optional romantic background music controls (manual start only)
  const ensureAudio = () => {
    if (!audioRef.current) {
      audioRef.current = new RomanticAudioEngine();
    }
    return audioRef.current;
  };

  const handleTogglePlay = useCallback(() => {
    const engine = ensureAudio();
    setMusicPlaying((prev) => {
      if (prev) {
        engine.pause();
        return false;
      }
      engine.setMuted(musicMuted);
      engine.start();
      return true;
    });
  }, [musicMuted]);

  const handleToggleMute = useCallback(() => {
    const engine = ensureAudio();
    setMusicMuted((prev) => {
      const next = !prev;
      engine.setMuted(next);
      return next;
    });
  }, []);

  const appState = loading ? 'loading' : view;

  return (
    <div
      data-testid="app-root"
      data-state={appState}
      onClick={handleGlobalClick}
      className="relative h-[100dvh] w-full overflow-hidden select-none"
    >
      {/* Layer 0: Full-Viewport Procedural Three.js 3D Romantic Pink World */}
      <RomanticWorld3D
        celebrating={accepted}
        speedBoostToken={speedBoostToken}
        burstToken={burstToken}
        worldShift={STATIC_SHIFT}
      />

      {/* Layer 1: Soft Neon Pink & Ambient Rose Illumination Halos (kept stationary) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -inset-12 z-[2] overflow-hidden"
      >
        <div
          className="animate-ambient-glow absolute -top-24 -left-24 h-96 w-96 rounded-full opacity-55"
          style={{
            background:
              'radial-gradient(circle, rgba(255,255,255,0.72) 0%, rgba(255,182,217,0.34) 48%, rgba(255,92,168,0) 75%)',
          }}
        />
        <div
          className="animate-ambient-glow absolute -bottom-24 -right-24 h-[28rem] w-[28rem] rounded-full opacity-55"
          style={{
            animationDelay: '-4s',
            background:
              'radial-gradient(circle, rgba(255,42,133,0.42) 0%, rgba(255,118,184,0.22) 50%, rgba(255,92,168,0) 76%)',
          }}
        />
        {/* Soft romantic rose-gold edge frame inside viewport */}
        <div className="absolute inset-16 rounded-[36px] border border-white/30 opacity-60 hidden md:block" />
      </div>

      {/* Layer 2: Floating Romantic Love Messages (shown on proposal, YES transition & final screen) */}
      {!loading && view !== 'scratch-gallery' && view !== 'love-letter' && (
        <FloatingLoveMessages celebrating={accepted} worldShift={STATIC_SHIFT} />
      )}

      {/* Slowly falling soft rose petals on final celebration screen */}
      {!loading && view === 'final-screen' && <FallingRosePetals />}

      {/* Soft romantic light & floating hearts transition veil as Scratch Gallery fades into Love Letter */}
      <AnimatePresence>
        {isFadingToLetter && (
          <motion.div
            key="gallery-to-letter-veil"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: 'easeInOut' }}
            className="scratch-letter-veil pointer-events-none fixed inset-0 z-30 flex items-center justify-center"
          >
            <motion.p
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.45 }}
              className="font-display px-6 text-center text-xl italic font-bold text-[#831843] drop-shadow-[0_2px_16px_rgba(255,255,255,0.95)] sm:text-3xl"
            >
              One last surprise for you, Lisa... 💌💗
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Layer 3: Proposal / YES Transition / Scratch Gallery / Love Letter / Final Romantic Screen */}
      <AnimatePresence mode="wait">
        {view === 'proposal' || view === 'yes-transition' || view === 'final-screen' ? (
          <main
            key={`centered-stage-${view}`}
            className="fixed inset-0 z-10 flex items-center justify-center overflow-hidden pointer-events-none"
          >
            {view === 'proposal' ? (
              <div
                key="proposal-stage"
                data-testid="proposal-stage"
                data-escape-count={escapeCount}
                data-escape-direction={escapeDirection}
                data-offset-x={noOffset.x}
                data-offset-y={noOffset.y}
                className="pointer-events-auto"
              >
                <ProposalCard
                  ref={cardRef}
                  teddyMood={teddyMood}
                  reactionText={reactionText}
                  escapeCount={escapeCount}
                  noEscaped={noEscaped}
                  yesButtonRef={yesButtonRef}
                  onYesClick={handleYesClick}
                  onYesHoverChange={handleYesHoverChange}
                  onNoEscape={handleNoEscape}
                  onTeddyBoop={handleTeddyBoop}
                />
              </div>
            ) : view === 'yes-transition' ? (
              <div key="yes-transition-stage" className="pointer-events-auto">
                <YesTransitionScreen
                  onContinue={handleEnterScratchGallery}
                  onTeddyBoop={handleTeddyBoop}
                />
              </div>
            ) : (
              <div key="final-screen-stage" className="pointer-events-auto">
                <FinalCelebrationScreen
                  onMoreHearts={handleMoreHearts}
                  onReadLetterAgain={handleOpenLoveLetter}
                  onReplay={handleReplayFromStart}
                  onTeddyBoop={handleTeddyBoop}
                />
              </div>
            )}
          </main>
        ) : view === 'scratch-gallery' ? (
          <ScratchSurprisePage
            key="scratch-gallery-stage"
            revealedSerials={revealedSerials}
            letterCountdownSec={letterCountdownSec}
            isFadingToLetter={isFadingToLetter}
            onRevealMemory={handleRevealMemory}
            onScratchSparkle={handleScratchSparkle}
            onOpenLoveLetter={handleOpenLoveLetter}
            onBackToProposal={handleBackToProposal}
            onMoreHearts={handleMoreHearts}
            onTeddyBoop={handleTeddyBoop}
          />
        ) : (
          <LoveLetterPage
            key="love-letter-stage"
            onBackToGallery={handleBackToGallery}
            onContinueToFinal={handleContinueToFinal}
            onEnvelopeOpen={handleEnvelopeOpen}
            onTeddyBoop={handleTeddyBoop}
          />
        )}
      </AnimatePresence>

      {/* Layer 3.5: Standalone Runaway NO Button gliding across the full viewport */}
      {!accepted && noEscaped && !loading && (
        <div className="fixed inset-0 z-20 flex items-center justify-center overflow-hidden pointer-events-none">
          <motion.button
            ref={floatingNoRef}
            type="button"
            data-testid="no-button"
            aria-label="NO — playful runaway button"
            initial={{ x: noOrigin.x, y: noOrigin.y, rotate: 0, scale: 1 }}
            animate={{ x: noOffset.x, y: noOffset.y, rotate: noTilt, scale: 1 }}
            transition={{
              x: { type: 'spring', stiffness: 360, damping: 20, mass: 0.7 },
              y: { type: 'spring', stiffness: 360, damping: 20, mass: 0.7 },
              rotate: { type: 'spring', stiffness: 280, damping: 16 },
            }}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') {
                fireFloatingNoEscape(e.clientX, e.clientY);
              }
            }}
            onMouseEnter={(e) => {
              fireFloatingNoEscape(e.clientX, e.clientY);
            }}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              fireFloatingNoEscape(e.clientX, e.clientY);
            }}
            onTouchStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const touch = e.touches[0];
              fireFloatingNoEscape(touch?.clientX, touch?.clientY);
            }}
            onFocus={() => {
              fireFloatingNoEscape(undefined, undefined);
            }}
            onClick={(e) => {
              // CRITICAL: NEVER register a NO selection or rejection message
              e.preventDefault();
              e.stopPropagation();
              fireFloatingNoEscape(e.clientX || undefined, e.clientY || undefined);
            }}
            className="btn-no-frosted proposal-btn-no pointer-events-auto rounded-full font-semibold tracking-wide whitespace-nowrap shrink-0 shadow-[0_14px_32px_-6px_rgba(190,24,93,0.34)] will-change-transform"
          >
            NO 🙈
          </motion.button>
        </div>
      )}

      {/* Layer 4: Optional Romantic Background Music Control Dock */}
      {!loading && (
        <MusicControlDock
          isPlaying={musicPlaying}
          isMuted={musicMuted}
          onTogglePlay={handleTogglePlay}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Subtle centered creator credit at bottom of Proposal & YES Transition screens */}
      {!loading && (view === 'proposal' || view === 'yes-transition') && (
        <CreatorCredit variant="floating" tone="light" />
      )}

      {/* Layer 5: 2D Heart Confetti, Explosion, Click Bursts & Sparkle Trail Canvas */}
      <ParticleEffectsOverlay
        ref={particlesRef}
        celebrating={view === 'yes-transition' || view === 'final-screen' || isFadingToLetter}
      />

      {/* Layer 6: Custom Pink Heart Love Cursor (Desktop) / Touch Bursts (Mobile) */}
      <LoveCursor onTrailPoint={handleTrailPoint} onTouchBurst={handleTouchBurst} />

      {/* Layer 7: Romantic Intro Loading Screen */}
      <AnimatePresence>{loading && <LoadingScreen progress={loadProgress} />}</AnimatePresence>
    </div>
  );
}
