import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { motion } from 'motion/react';
import { Expand, Heart } from 'lucide-react';
import type { MemoryPhoto } from '../data/isuRaatPhotos';
import {
  SCRATCH_REVEAL_THRESHOLD,
  createScratchGrid,
  getScratchBrushRadius,
  shouldAutoReveal,
  stampScratchSegment,
  type ScratchGrid,
} from '../utils/scratchMath';

interface ScratchPhotoCardProps {
  photo: MemoryPhoto;
  totalCount: number;
  revealed: boolean;
  /** Emphasize the demo hand slightly on the first unrevealed card */
  featuredHint?: boolean;
  onReveal: (serial: number, rect: DOMRect | null) => void;
  onScratchSparkle: (clientX: number, clientY: number) => void;
  onOpenLightbox: (photo: MemoryPhoto) => void;
  className?: string;
}

function drawMiniHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const s = size * 0.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.78);
  ctx.bezierCurveTo(cx + s * 0.25, cy + s * 0.45, cx + s * 1.05, cy + s * 0.05, cx + s * 1.05, cy - s * 0.32);
  ctx.bezierCurveTo(cx + s * 1.05, cy - s * 0.8, cx + s * 0.4, cy - s * 0.92, cx, cy - s * 0.36);
  ctx.bezierCurveTo(cx - s * 0.4, cy - s * 0.92, cx - s * 1.05, cy - s * 0.8, cx - s * 1.05, cy - s * 0.32);
  ctx.bezierCurveTo(cx - s * 1.05, cy + s * 0.05, cx - s * 0.25, cy + s * 0.45, cx, cy + s * 0.78);
  ctx.closePath();
  ctx.fill();
}

/**
 * Paints a 100% opaque satin rose-pink metallic scratch foil onto the canvas
 * with soft shimmer bands, embossed mini-hearts, and delicate rose-gold border art.
 */
function paintOpaquePinkFoil(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  serial: number,
) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  // Base opaque rose-pink metallic gradient (rich rose depth for crisp white instruction legibility)
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#ff73b6');
  grad.addColorStop(0.24, '#f84e9f');
  grad.addColorStop(0.5, '#ff8ec6');
  grad.addColorStop(0.76, '#f64a9b');
  grad.addColorStop(1, '#e8348a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Diagonal luminous silk reflection bands
  const sheen = ctx.createLinearGradient(w * 0.1, 0, w * 0.9, h);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(0.28, 'rgba(255, 245, 250, 0.22)');
  sheen.addColorStop(0.36, 'rgba(255, 255, 255, 0.03)');
  sheen.addColorStop(0.64, 'rgba(255, 240, 248, 0.18)');
  sheen.addColorStop(0.72, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Subtle repeating embossed mini-hearts across foil
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  const stepX = 36;
  const stepY = 34;
  for (let row = 0; row * stepY < h + stepY; row++) {
    const offsetX = row % 2 === 0 ? 0 : stepX * 0.5;
    for (let col = -1; col * stepX < w + stepX; col++) {
      const hx = col * stepX + offsetX;
      const hy = row * stepY;
      drawMiniHeart(ctx, hx, hy, (row + col + serial) % 3 === 0 ? 9 : 6.5);
    }
  }

  // Deterministic subtle metallic foil sparkle flecks
  let seed = (serial * 2654435761 + 1013904223) >>> 0;
  const rand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  for (let i = 0; i < 85; i++) {
    const sx = rand() * w;
    const sy = rand() * h;
    const r = 0.7 + rand() * 1.4;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 224, 240, 0.28)';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate inner decorative foil frame line
  const inset = Math.max(10, Math.round(w * 0.05));
  const r = 10;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, r);
  ctx.stroke();

  // Soft corner dots on foil border
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  const corners = [
    [inset + 8, inset + 8],
    [w - inset - 8, inset + 8],
    [inset + 8, h - inset - 8],
    [w - inset - 8, h - inset - 8],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Embossed top serial mark (scratches right off under the user's stroke!)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = `600 ${Math.max(11, Math.round(w * 0.042))}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Memory #${serial}`, w / 2, inset + 22);

  // Soft center radial glow circle behind the instruction icon
  const rg = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.34);
  rg.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
  rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

/** Delicate tiny 5-petal corner blossom SVG */
function TinyCornerFlower({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g fill="#ff85c0" opacity="0.92">
        <circle cx="12" cy="6.2" r="3.4" />
        <circle cx="17.5" cy="10.2" r="3.4" />
        <circle cx="15.4" cy="16.6" r="3.4" />
        <circle cx="8.6" cy="16.6" r="3.4" />
        <circle cx="6.5" cy="10.2" r="3.4" />
      </g>
      <circle cx="12" cy="12" r="2.7" fill="#fff3b0" />
    </svg>
  );
}

/** Tiny glossy corner heart SVG */
function TinyCornerHeart({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <path
        d="M10 17.2C9.5 16.8 2.4 11.7 2.4 6.8C2.4 4.1 4.5 2.2 6.9 2.2C8.3 2.2 9.4 2.9 10 3.9C10.6 2.9 11.7 2.2 13.1 2.2C15.5 2.2 17.6 4.1 17.6 6.8C17.6 11.7 10.5 16.8 10 17.2Z"
        fill="#ff4c9b"
      />
      <ellipse cx="6.7" cy="5.7" rx="1.2" ry="0.7" transform="rotate(-28 6.7 5.7)" fill="#ffd8eb" />
    </svg>
  );
}

/** Floating celebration hearts that drift around the frame right when revealed */
const REVEAL_HEARTS = [
  { left: '8%', delay: '0ms', size: 14 },
  { left: '24%', delay: '180ms', size: 11 },
  { left: '48%', delay: '90ms', size: 15 },
  { left: '72%', delay: '240ms', size: 12 },
  { left: '88%', delay: '130ms', size: 14 },
  { left: '62%', delay: '340ms', size: 10 },
];

export function ScratchPhotoCard({
  photo,
  totalCount,
  revealed,
  featuredHint = false,
  onReveal,
  onScratchSparkle,
  onOpenLightbox,
  className = '',
}: ScratchPhotoCardProps) {
  const frameRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridRef = useRef<ScratchGrid>(createScratchGrid(32, 40));
  const isDrawingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const lastSparkleTimeRef = useRef(0);
  const revealedRef = useRef(revealed);
  const canvasSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });

  const [foilReady, setFoilReady] = useState(false);
  const [hasStarted, setHasStarted] = useState(revealed);
  const [progressRatio, setProgressRatio] = useState(revealed ? 1 : 0);
  const [justRevealed, setJustRevealed] = useState(false);
  const [imgError, setImgError] = useState(false);

  revealedRef.current = revealed;

  // Initialize & resize HTML5 Canvas while preserving any partial scratch progress
  const initOrResizeCanvas = useCallback(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const rect = stage.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width));
    const h = Math.max(150, Math.round(rect.height));
    const prev = canvasSizeRef.current;

    if (prev.w === w && prev.h === h && foilReady) return;

    // Preserve previous partially-scratched bitmap across responsive resizes
    let snapshot: HTMLCanvasElement | null = null;
    if (prev.w > 0 && prev.h > 0 && gridRef.current.clearedCount > 0 && !revealedRef.current) {
      snapshot = document.createElement('canvas');
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      const sCtx = snapshot.getContext('2d');
      if (sCtx) {
        sCtx.drawImage(canvas, 0, 0);
      }
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvasSizeRef.current = { w, h };

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (revealedRef.current) {
      ctx.clearRect(0, 0, w, h);
    } else if (snapshot) {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(snapshot, 0, 0, w, h);
    } else {
      paintOpaquePinkFoil(ctx, w, h, photo.serial);
    }
    setFoilReady(true);
  }, [foilReady, photo.serial]);

  useLayoutEffect(() => {
    initOrResizeCanvas();
  }, [initOrResizeCanvas]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      initOrResizeCanvas();
    });
    ro.observe(stage);
    return () => ro.disconnect();
  }, [initOrResizeCanvas]);

  // Clear reveal burst animation class cleanly after it plays
  useEffect(() => {
    if (!justRevealed) return;
    const t = window.setTimeout(() => setJustRevealed(false), 1800);
    return () => window.clearTimeout(t);
  }, [justRevealed]);

  // Synchronize if revealed externally (shouldn't happen normally, keeps card consistent)
  useEffect(() => {
    if (revealed) {
      setHasStarted(true);
      setProgressRatio(1);
    }
  }, [revealed]);

  const eraseStroke = useCallback(
    (
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
      clientX: number,
      clientY: number,
      isTouch: boolean,
    ) => {
      if (revealedRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const { w, h } = canvasSizeRef.current;
      if (!ctx || w <= 0 || h <= 0) return;

      const brushRadius = getScratchBrushRadius(w, isTouch);

      // Erase smoothly using HTML5 Canvas destination-out compositing
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = brushRadius * 2;
      ctx.strokeStyle = 'rgba(0, 0, 0, 1)';
      ctx.fillStyle = 'rgba(0, 0, 0, 1)';

      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, toY);
      ctx.stroke();

      // Solid circular cap guarantees crisp reveal even on short wiggles
      ctx.beginPath();
      ctx.arc(toX, toY, brushRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle shimmering sparkles while scratching (throttled for 60fps perf)
      const now = performance.now();
      if (now - lastSparkleTimeRef.current > 42) {
        lastSparkleTimeRef.current = now;
        onScratchSparkle(clientX, clientY);
      }

      // Track cleared coverage on independent per-card logical grid
      const nextRatio = stampScratchSegment(
        gridRef.current,
        w,
        h,
        fromX,
        fromY,
        toX,
        toY,
        brushRadius,
      );

      setHasStarted(true);
      setProgressRatio(nextRatio);

      // Auto-complete reveal with glowing celebration at ~65% cleared
      if (shouldAutoReveal(nextRatio, SCRATCH_REVEAL_THRESHOLD)) {
        revealedRef.current = true;
        isDrawingRef.current = false;
        activePointerIdRef.current = null;
        lastPtRef.current = null;
        setProgressRatio(1);
        setJustRevealed(true);
        onReveal(photo.serial, frameRef.current?.getBoundingClientRect() ?? null);
      }
    },
    [onReveal, onScratchSparkle, photo.serial],
  );

  const getLocalPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (revealedRef.current) return;
    // Ignore secondary mouse buttons (right click)
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.stopPropagation();
    const pt = getLocalPoint(e.clientX, e.clientY);
    if (!pt) return;

    isDrawingRef.current = true;
    activePointerIdRef.current = e.pointerId;
    lastPtRef.current = pt;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic PointerEvents in automated tests may not register active pointers
    }

    // Small single dab on press — NEVER completes reveal on a mere click
    eraseStroke(pt.x, pt.y, pt.x, pt.y, e.clientX, e.clientY, e.pointerType === 'touch');
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (revealedRef.current || !isDrawingRef.current) return;
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;

    e.stopPropagation();
    const pt = getLocalPoint(e.clientX, e.clientY);
    if (!pt) return;

    const prev = lastPtRef.current ?? pt;
    lastPtRef.current = pt;
    eraseStroke(prev.x, prev.y, pt.x, pt.y, e.clientX, e.clientY, e.pointerType === 'touch');
  };

  const endStroke = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;
    isDrawingRef.current = false;
    activePointerIdRef.current = null;
    lastPtRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic events
    }
  };

  const pctDisplay = Math.min(100, Math.round(progressRatio * 100));
  const serialLabel = String(photo.serial).padStart(2, '0');

  return (
    <motion.article
      ref={frameRef}
      data-testid={`scratch-card-${photo.serial}`}
      data-serial={photo.serial}
      data-revealed={revealed ? 'true' : 'false'}
      data-scratch-progress={progressRatio.toFixed(3)}
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, delay: Math.min(photo.serial - 1, 6) * 0.055, ease: [0.16, 1, 0.3, 1] }}
      className={`scratch-photo-frame relative flex flex-col ${
        revealed ? 'scratch-photo-frame-revealed' : ''
      } ${justRevealed ? 'scratch-frame-glow-burst' : ''} ${className}`}
    >
      {/* Delicate minimal corner decorations (small heart & tiny blossom) */}
      <TinyCornerFlower className="pointer-events-none absolute -top-2 -left-2 z-20 h-5 w-5 sm:h-6 sm:w-6 drop-shadow-[0_2px_4px_rgba(225,29,116,0.22)]" />
      <TinyCornerHeart className="pointer-events-none absolute -top-1.5 -right-1.5 z-20 h-4 w-4 sm:h-[18px] sm:w-[18px] drop-shadow-[0_2px_4px_rgba(225,29,116,0.28)]" />
      <TinyCornerHeart className="pointer-events-none absolute -bottom-1.5 -left-1.5 z-20 h-3.5 w-3.5 sm:h-4 sm:w-4 opacity-80" />
      <TinyCornerFlower className="pointer-events-none absolute -bottom-2 -right-2 z-20 h-4 w-4 sm:h-5 sm:w-5 opacity-85" />

      {/* Tiny floating celebration hearts rising around the frame on reveal */}
      {justRevealed && (
        <div aria-hidden="true" className="pointer-events-none absolute -inset-3 z-30 overflow-visible">
          {REVEAL_HEARTS.map((h, idx) => (
            <span
              key={idx}
              className="scratch-reveal-float-heart absolute bottom-4"
              style={{
                left: h.left,
                animationDelay: h.delay,
                fontSize: `${h.size}px`,
              }}
            >
              💗
            </span>
          ))}
        </div>
      )}

      {/* Quiet unboxed editorial serial line (zero pills) */}
      <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] sm:text-xs font-medium text-[#8b2252]/80">
        <span className="tabular-nums tracking-wide">
          {serialLabel} / {String(totalCount).padStart(2, '0')}
        </span>
        <span className="tabular-nums text-[#b81d60]/80">
          {revealed ? 'Revealed' : hasStarted ? `${pctDisplay}% scratched` : 'Hidden'}
        </span>
      </div>

      {/* Photo window + independent HTML5 Canvas scratch foil */}
      <div
        ref={stageRef}
        className="scratch-photo-well relative aspect-[4/5] w-full overflow-hidden bg-gradient-to-br from-[#fff5fa] via-[#ffeaf4] to-[#ffdceb]"
      >
        {/* Underlying REAL uploaded photograph — original aspect ratio & quality preserved */}
        {!imgError ? (
          <img
            src={photo.src}
            alt={photo.alt}
            referrerPolicy="no-referrer"
            draggable={false}
            loading={photo.serial <= 3 ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setImgError(true)}
            className={`h-full w-full select-none object-contain object-center transition-opacity duration-300 ${
              foilReady || revealed ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#ffe2f0] to-[#ffc2de] p-4 text-center text-[#831843]">
            <Heart className="h-7 w-7 text-[#ff2a85]" />
            <span className="text-xs font-semibold">Memory #{photo.serial} of Isu Raat</span>
          </div>
        )}

        {/* Opaque pink flash-guard until first synchronous canvas paint */}
        {!foilReady && !revealed && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-[#ff8ac3] via-[#ff64ae] to-[#f94f9d]"
          />
        )}

        {/* Soft pink sparkle shimmer flash across photo the moment reveal completes */}
        {justRevealed && (
          <div
            aria-hidden="true"
            className="scratch-reveal-flash pointer-events-none absolute inset-0 z-10"
          />
        )}

        {/* Real HTML5 Canvas scratch layer using destination-out compositing */}
        <canvas
          ref={canvasRef}
          data-testid={`scratch-canvas-${photo.serial}`}
          aria-label={`Scratch here to reveal memory ${photo.serial} of Isu Raat`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
          onClick={(e) => {
            // Stop global sparkle click bursts & NEVER auto-reveal on a click
            e.stopPropagation();
          }}
          className={`absolute inset-0 z-10 h-full w-full select-none transition-[opacity,transform] duration-500 ease-out ${
            revealed
              ? 'pointer-events-none scale-105 opacity-0'
              : 'touch-none cursor-grab active:cursor-grabbing opacity-100'
          }`}
        />

        {/* Animated Scratch Instruction Demo (disappears gently once visitor starts scratching this card) */}
        {!revealed && (
          <div
            aria-hidden="true"
            data-testid={`scratch-hint-${photo.serial}`}
            className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-4 text-center transition-opacity duration-300 ${
              hasStarted ? 'opacity-0' : featuredHint ? 'opacity-100' : 'opacity-90'
            }`}
          >
            {/* Friendly instruction copy */}
            <p className="font-display text-[13.5px] sm:text-[15.5px] font-bold leading-snug text-white drop-shadow-[0_2px_10px_rgba(105,6,50,0.72)] [text-wrap:balance]">
              Scratch Here To Reveal Your Memory ✨
            </p>

            {/* Small animated arrow pointing down toward the scratch surface */}
            <svg
              viewBox="0 0 24 24"
              className="scratch-demo-arrow my-1.5 h-5 w-5 text-white drop-shadow-[0_2px_6px_rgba(140,14,68,0.45)]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 5v13" />
              <path d="M7 13l5 5 5-5" />
            </svg>

            {/* Animated back-and-forth scratching gesture track */}
            <div className="relative mt-0.5 flex h-12 w-28 items-center justify-center">
              {/* Soft shimmering zig-zag swipe track */}
              <svg
                viewBox="0 0 112 36"
                className="h-8 w-24 opacity-80"
                fill="none"
                stroke="rgba(255,255,255,0.72)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path
                  d="M14 24 Q 34 8, 56 18 T 98 14"
                  strokeDasharray="6 6"
                />
              </svg>

              {/* Desktop (fine pointer): cute animated hand/cursor */}
              <span className="scratch-demo-pointer-desktop scratch-demo-glide absolute left-1/2 top-1/2 -ml-4 -mt-4">
                <svg
                  viewBox="0 0 36 36"
                  className="h-9 w-9 drop-shadow-[0_4px_10px_rgba(131,24,67,0.42)]"
                >
                  {/* Glossy mouse-hand pointer */}
                  <path
                    d="M14 6.5a2.3 2.3 0 0 1 4.6 0v9.2l1.6-.6a2.2 2.2 0 0 1 2.9 1.6l.3 1.1 1.5-.4a2.1 2.1 0 0 1 2.6 1.7l.7 4.7c.5 3.6-2.2 6.9-5.9 6.9h-5.6c-2.6 0-5-1.5-6.1-3.9l-3.1-6.5a2.2 2.2 0 0 1 3.7-2.2l2.8 3.1V6.5Z"
                    fill="#ffffff"
                    stroke="#be185d"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <circle cx="16.3" cy="5.5" r="2.6" fill="#ff2a85" opacity="0.28" />
                </svg>
              </span>

              {/* Mobile / Touch (coarse pointer): cute animated finger-swipe */}
              <span className="scratch-demo-pointer-touch scratch-demo-glide absolute left-1/2 top-1/2 -ml-4 -mt-4">
                <svg
                  viewBox="0 0 36 36"
                  className="h-9 w-9 drop-shadow-[0_4px_10px_rgba(131,24,67,0.42)]"
                >
                  <circle cx="16.5" cy="7.5" r="5" fill="rgba(255,255,255,0.45)" />
                  <path
                    d="M14.2 8.2a2.3 2.3 0 0 1 4.6 0v8.2l1.7-.5a2.1 2.1 0 0 1 2.6 1.5l.4 1.3 1.4-.3a2 2 0 0 1 2.4 1.7l.6 4.4c.5 3.5-2.2 6.7-5.8 6.7h-5.1c-2.6 0-4.9-1.4-6-3.7l-2.9-5.9a2.1 2.1 0 0 1 3.5-2.2l2.6 2.7V8.2Z"
                    fill="#fff7fb"
                    stroke="#be185d"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          </div>
        )}

        {/* Subtle fullscreen view affordance strictly AFTER reveal so photo remains uncluttered */}
        {revealed && !imgError && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenLightbox(photo);
            }}
            aria-label={`View memory ${photo.serial} of Isu Raat full size`}
            className="group absolute inset-0 z-10 flex items-end justify-end p-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#e11d74]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-[#9d174d] opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 sm:h-8 sm:w-8">
              <Expand className="h-3.5 w-3.5" />
            </span>
          </button>
        )}
      </div>

      {/* Fixed-height romantic caption area (zero layout shift between hidden & revealed) */}
      <div className="mt-2 flex min-h-[24px] items-center justify-center px-1 text-center">
        {revealed ? (
          <motion.p
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            data-testid={`scratch-caption-${photo.serial}`}
            className="font-display italic text-[12.5px] sm:text-[13.5px] font-semibold text-[#9d174d]"
          >
            Another beautiful memory of you 💗
          </motion.p>
        ) : (
          <p className="text-[11px] sm:text-xs font-medium text-[#9d174d]/70">
            {hasStarted ? (
              'Keep scratching to reveal… ✨'
            ) : (
              <>
                <span className="scratch-demo-pointer-desktop">
                  Memory #{photo.serial} · Drag across to scratch
                </span>
                <span className="scratch-demo-pointer-touch">
                  Memory #{photo.serial} · Swipe finger to scratch
                </span>
              </>
            )}
          </p>
        )}
      </div>
    </motion.article>
  );
}
