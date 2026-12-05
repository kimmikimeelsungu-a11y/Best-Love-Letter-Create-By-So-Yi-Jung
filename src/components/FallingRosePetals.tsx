interface PetalSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
  color: string;
  accent: string;
}

const PETALS: readonly PetalSpec[] = [
  { id: 1, leftPct: 6, sizePx: 18, durationSec: 13.5, delaySec: -2.1, opacity: 0.78, color: '#ff8ec4', accent: '#ffd2e7' },
  { id: 2, leftPct: 14, sizePx: 14, durationSec: 16.0, delaySec: -7.4, opacity: 0.66, color: '#ffb4d8', accent: '#fff0f7' },
  { id: 3, leftPct: 24, sizePx: 20, durationSec: 14.8, delaySec: -4.2, opacity: 0.72, color: '#ff69b0', accent: '#ffc2df' },
  { id: 4, leftPct: 36, sizePx: 15, durationSec: 17.2, delaySec: -10.5, opacity: 0.64, color: '#ff9fcd', accent: '#ffe4f1' },
  { id: 5, leftPct: 49, sizePx: 17, durationSec: 15.1, delaySec: -1.4, opacity: 0.62, color: '#ffb8da', accent: '#ffffff' },
  { id: 6, leftPct: 62, sizePx: 19, durationSec: 13.8, delaySec: -6.2, opacity: 0.74, color: '#ff73b6', accent: '#ffcee6' },
  { id: 7, leftPct: 74, sizePx: 15, durationSec: 16.6, delaySec: -9.8, opacity: 0.68, color: '#ffa6d1', accent: '#ffebf4' },
  { id: 8, leftPct: 85, sizePx: 21, durationSec: 14.2, delaySec: -3.5, opacity: 0.76, color: '#ff5ea9', accent: '#ffc0de' },
  { id: 9, leftPct: 93, sizePx: 14, durationSec: 15.8, delaySec: -11.3, opacity: 0.64, color: '#ffc0df', accent: '#fff4f9' },
  { id: 10, leftPct: 30, sizePx: 13, durationSec: 18.4, delaySec: -13.1, opacity: 0.56, color: '#ff82be', accent: '#ffd8eb' },
  { id: 11, leftPct: 79, sizePx: 16, durationSec: 17.5, delaySec: -5.1, opacity: 0.6, color: '#ff97c9', accent: '#ffe6f2' },
];

/**
 * Lightweight, pointer-events-none slowly falling SVG rose petals.
 * Pure CSS transform/opacity keyframes; respects prefers-reduced-motion.
 */
export function FallingRosePetals() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[12] overflow-hidden"
    >
      {PETALS.map((p) => (
        <span
          key={p.id}
          className="falling-rose-petal absolute -top-8 block"
          style={{
            left: `${p.leftPct}%`,
            width: `${p.sizePx}px`,
            height: `${p.sizePx * 1.25}px`,
            opacity: p.opacity,
            animationDuration: `${p.durationSec}s`,
            animationDelay: `${p.delaySec}s`,
          }}
        >
          <svg viewBox="0 0 24 30" className="h-full w-full drop-shadow-[0_4px_8px_rgba(225,29,116,0.2)]">
            <defs>
              <linearGradient id={`petal-g-${p.id}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={p.accent} />
                <stop offset="100%" stopColor={p.color} />
              </linearGradient>
            </defs>
            <path
              d="M12 2 C19 4, 23 12, 20 20 C18 25, 14 28, 12 28 C10 28, 5 24, 3.5 18 C1.5 10, 6 4, 12 2 Z"
              fill={`url(#petal-g-${p.id})`}
            />
            <path
              d="M12 5 C13 11, 13.5 18, 12 25"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="0.9"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        </span>
      ))}
    </div>
  );
}
