import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface ParticleOverlayHandle {
  spawnBurst: (x: number, y: number, count?: number) => void;
  spawnTrail: (x: number, y: number) => void;
  spawnScratchSparkle: (x: number, y: number) => void;
  launchCelebration: () => void;
}

interface Particle {
  kind: 'heart' | 'sparkle' | 'confetti' | 'petal';
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  size: number;
  rotation: number;
  vRot: number;
  flip: number;
  vFlip: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface ParticleEffectsOverlayProps {
  celebrating: boolean;
}

const COLORS = ['#ff1e7a', '#ff4c9b', '#ff7eb9', '#ffb3d6', '#ffffff', '#ffd166', '#f43f8e'];
const MAX_PARTICLES = 320;

function drawHeart(ctx: CanvasRenderingContext2D, size: number): void {
  const s = size * 0.5;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(s * 0.25, s * 0.55, s * 1.15, s * 0.05, s * 1.15, -s * 0.35);
  ctx.bezierCurveTo(s * 1.15, -s * 0.88, s * 0.42, -s * 1.0, 0, -s * 0.42);
  ctx.bezierCurveTo(-s * 0.42, -s * 1.0, -s * 1.15, -s * 0.88, -s * 1.15, -s * 0.35);
  ctx.bezierCurveTo(-s * 1.15, s * 0.05, -s * 0.25, s * 0.55, 0, s * 0.85);
  ctx.closePath();
  ctx.fill();
}

function drawSparkle(ctx: CanvasRenderingContext2D, size: number): void {
  const r = size * 0.58;
  const inner = r * 0.22;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(inner, -inner, r, 0);
  ctx.quadraticCurveTo(inner, inner, 0, r);
  ctx.quadraticCurveTo(-inner, inner, -r, 0);
  ctx.quadraticCurveTo(-inner, -inner, 0, -r);
  ctx.closePath();
  ctx.fill();
}

function drawPetal(ctx: CanvasRenderingContext2D, size: number): void {
  const s = size * 0.52;
  ctx.beginPath();
  ctx.moveTo(0, s);
  ctx.bezierCurveTo(s * 0.9, s * 0.4, s * 0.85, -s * 0.7, 0, -s);
  ctx.bezierCurveTo(-s * 0.85, -s * 0.7, -s * 0.9, s * 0.4, 0, s);
  ctx.closePath();
  ctx.fill();
}

export const ParticleEffectsOverlay = forwardRef<ParticleOverlayHandle, ParticleEffectsOverlayProps>(
  function ParticleEffectsOverlay({ celebrating }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const rafRef = useRef<number>(0);
    const runningRef = useRef(false);
    const celebratingRef = useRef(celebrating);
    const lastTimeRef = useRef(0);
    const showerAccRef = useRef(0);

    const ensureLoopRef = useRef<() => void>(() => {});

    const pushParticle = (p: Particle) => {
      const list = particlesRef.current;
      if (list.length >= MAX_PARTICLES) {
        list.shift();
      }
      list.push(p);
    };

    useImperativeHandle(ref, () => ({
      spawnBurst(x: number, y: number, count = 12) {
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
          const speed = 70 + Math.random() * 175;
          const isSpark = i % 3 === 2;
          pushParticle({
            kind: isSpark ? 'sparkle' : 'heart',
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 65,
            gravity: isSpark ? 140 : 190,
            drag: 0.97,
            size: isSpark ? 8 + Math.random() * 7 : 10 + Math.random() * 11,
            rotation: (Math.random() - 0.5) * 0.8,
            vRot: (Math.random() - 0.5) * 3.5,
            flip: 0,
            vFlip: (Math.random() - 0.5) * 4,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            alpha: 1,
            life: 0,
            maxLife: 0.85 + Math.random() * 0.55,
          });
        }
        ensureLoopRef.current();
      },
      spawnTrail(x: number, y: number) {
        const isHeart = Math.random() < 0.48;
        pushParticle({
          kind: isHeart ? 'heart' : 'sparkle',
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 28,
          vy: -22 - Math.random() * 34,
          gravity: -8,
          drag: 0.98,
          size: isHeart ? 7 + Math.random() * 6 : 6 + Math.random() * 5,
          rotation: (Math.random() - 0.5) * 0.6,
          vRot: (Math.random() - 0.5) * 2.2,
          flip: 0,
          vFlip: 0,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          alpha: 0.92,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
        });
        ensureLoopRef.current();
      },
      spawnScratchSparkle(x: number, y: number) {
        const sparkleColors = ['#ffffff', '#ffd1e6', '#ff85c0', '#ff4c9b', '#ffe599'];
        for (let i = 0; i < 3; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 26 + Math.random() * 68;
          const isHeart = i === 2 && Math.random() < 0.42;
          pushParticle({
            kind: isHeart ? 'heart' : 'sparkle',
            x: x + (Math.random() - 0.5) * 14,
            y: y + (Math.random() - 0.5) * 14,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 22,
            gravity: 65,
            drag: 0.94,
            size: isHeart ? 7 + Math.random() * 4 : 6 + Math.random() * 6,
            rotation: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 4,
            flip: 0,
            vFlip: 0,
            color: sparkleColors[Math.floor(Math.random() * sparkleColors.length)],
            alpha: 0.96,
            life: 0,
            maxLife: 0.42 + Math.random() * 0.28,
          });
        }
        ensureLoopRef.current();
      },
      launchCelebration() {
        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 800;
        const cx = vw * 0.5;
        const cy = vh * 0.48;

        // Spectacular central pink heart explosion + dual side confetti cannons
        for (let i = 0; i < 85; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 160 + Math.random() * 520;
          const roll = Math.random();
          const kind: Particle['kind'] =
            roll < 0.55 ? 'heart' : roll < 0.78 ? 'confetti' : roll < 0.9 ? 'petal' : 'sparkle';
          pushParticle({
            kind,
            x: cx + (Math.random() - 0.5) * 40,
            y: cy + (Math.random() - 0.5) * 30,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 180,
            gravity: kind === 'petal' ? 120 : 280,
            drag: 0.978,
            size: kind === 'heart' ? 12 + Math.random() * 14 : 10 + Math.random() * 10,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 5.2,
            flip: Math.random() * Math.PI,
            vFlip: (Math.random() - 0.5) * 7.5,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            alpha: 1,
            life: 0,
            maxLife: 1.8 + Math.random() * 1.4,
          });
        }

        // Left & right corner confetti cannons
        for (const side of [0, 1]) {
          const sx = side === 0 ? vw * 0.08 : vw * 0.92;
          const sy = vh * 0.86;
          for (let i = 0; i < 28; i++) {
            const baseAngle = side === 0 ? -Math.PI * 0.34 : -Math.PI * 0.66;
            const angle = baseAngle + (Math.random() - 0.5) * 0.55;
            const speed = 380 + Math.random() * 440;
            pushParticle({
              kind: i % 3 === 0 ? 'confetti' : 'heart',
              x: sx,
              y: sy,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              gravity: 340,
              drag: 0.985,
              size: 11 + Math.random() * 11,
              rotation: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 6,
              flip: Math.random() * Math.PI,
              vFlip: (Math.random() - 0.5) * 8,
              color: COLORS[Math.floor(Math.random() * COLORS.length)],
              alpha: 1,
              life: 0,
              maxLife: 2.0 + Math.random() * 1.2,
            });
          }
        }
        ensureLoopRef.current();
      },
    }));

    useEffect(() => {
      celebratingRef.current = celebrating;
      if (celebrating) {
        ensureLoopRef.current();
      }
    }, [celebrating]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
        canvas.style.width = `${window.innerWidth}px`;
        canvas.style.height = `${window.innerHeight}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize);

      const step = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000));
        lastTimeRef.current = now;

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        ctx.clearRect(0, 0, vw, vh);

        // Continuous romantic heart confetti & rose petal shower while celebrating
        if (celebratingRef.current) {
          showerAccRef.current += dt;
          while (showerAccRef.current >= 0.085) {
            showerAccRef.current -= 0.085;
            const r = Math.random();
            pushParticle({
              kind: r < 0.55 ? 'heart' : r < 0.8 ? 'petal' : 'sparkle',
              x: Math.random() * vw,
              y: -18,
              vx: (Math.random() - 0.5) * 60,
              vy: 75 + Math.random() * 105,
              gravity: 22,
              drag: 0.995,
              size: 10 + Math.random() * 12,
              rotation: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 2.5,
              flip: Math.random() * Math.PI,
              vFlip: (Math.random() - 0.5) * 4.5,
              color: COLORS[Math.floor(Math.random() * COLORS.length)],
              alpha: 0.92,
              life: 0,
              maxLife: 4.8 + Math.random() * 2.4,
            });
          }
        }

        const list = particlesRef.current;
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.life += dt;
          if (p.life >= p.maxLife || p.y > vh + 50) {
            list.splice(i, 1);
            continue;
          }

          const dragFactor = Math.pow(p.drag, dt * 60);
          p.vx *= dragFactor;
          p.vy = p.vy * dragFactor + p.gravity * dt;
          p.x += p.vx * dt + (p.kind === 'petal' ? Math.sin(p.life * 3.2 + i) * 18 * dt : 0);
          p.y += p.vy * dt;
          p.rotation += p.vRot * dt;
          p.flip += p.vFlip * dt;

          const t = p.life / p.maxLife;
          const opacity = t < 0.12 ? (t / 0.12) * p.alpha : (1 - (t - 0.12) / 0.88) * p.alpha;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          if (p.vFlip !== 0) {
            ctx.scale(Math.max(0.25, Math.abs(Math.cos(p.flip))), 1);
          }
          ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
          ctx.fillStyle = p.color;

          if (p.kind === 'heart') {
            drawHeart(ctx, p.size);
          } else if (p.kind === 'sparkle') {
            drawSparkle(ctx, p.size);
          } else if (p.kind === 'petal') {
            drawPetal(ctx, p.size);
          } else {
            // Heart-themed confetti ribbon tile
            ctx.fillRect(-p.size * 0.45, -p.size * 0.22, p.size * 0.9, p.size * 0.44);
          }
          ctx.restore();
        }

        if (list.length > 0 || celebratingRef.current) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          runningRef.current = false;
        }
      };

      ensureLoopRef.current = () => {
        if (runningRef.current) return;
        runningRef.current = true;
        lastTimeRef.current = performance.now();
        rafRef.current = requestAnimationFrame(step);
      };

      if (celebratingRef.current) {
        ensureLoopRef.current();
      }

      return () => {
        cancelAnimationFrame(rafRef.current);
        runningRef.current = false;
        window.removeEventListener('resize', resize);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        data-testid="particle-overlay-canvas"
        className="fixed inset-0 z-40 pointer-events-none"
        aria-hidden="true"
      />
    );
  },
);
