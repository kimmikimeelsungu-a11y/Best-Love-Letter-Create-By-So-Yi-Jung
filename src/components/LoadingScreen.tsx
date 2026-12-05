import { motion } from 'motion/react';

interface LoadingScreenProps {
  progress: number;
}

export function LoadingScreen({ progress }: LoadingScreenProps) {
  return (
    <motion.div
      data-testid="loading-screen"
      role="status"
      aria-live="polite"
      aria-label="Loading your romantic surprise"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center px-6 text-center overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 30% 24%, #fff4f9 0%, #ffcce3 38%, #ff93c4 74%, #ff5da8 100%)',
      }}
    >
      {/* Ambient glowing halo behind emblem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-72 w-72 rounded-full opacity-70 animate-ambient-glow"
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(255,158,204,0.38) 50%, rgba(255,92,168,0) 75%)',
        }}
      />

      <motion.div
        initial={{ scale: 0.82, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex flex-col items-center"
      >
        {/* Glossy layered pink heart emblem */}
        <div
          className="animate-heartbeat mb-5 flex h-20 w-20 items-center justify-center"
          style={{ filter: 'drop-shadow(0 14px 28px rgba(225, 29, 116, 0.48))' }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 64 64" className="h-20 w-20" fill="none">
            <defs>
              <linearGradient id="loadHeartGrad" x1="10" y1="8" x2="54" y2="58" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ff85bd" />
                <stop offset="48%" stopColor="#ff1e7a" />
                <stop offset="100%" stopColor="#be185d" />
              </linearGradient>
            </defs>
            <path
              d="M32 56C32 56 8 40.6 8 23.2C8 14.8 14.6 8.5 22.4 8.5C27.2 8.5 30.4 11.1 32 14.2C33.6 11.1 36.8 8.5 41.6 8.5C49.4 8.5 56 14.8 56 23.2C56 40.6 32 56 32 56Z"
              fill="url(#loadHeartGrad)"
              stroke="#ffffff"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <ellipse
              cx="21.5"
              cy="19.5"
              rx="5.2"
              ry="2.8"
              transform="rotate(-28 21.5 19.5)"
              fill="#ffffff"
              fillOpacity="0.6"
            />
          </svg>
        </div>

        <p className="font-display italic text-2xl sm:text-3xl font-semibold text-[#6b0f37] tracking-tight">
          Preparing something from my heart...
        </p>

        {/* Smooth rose-pearl progress track */}
        <div className="mt-5 h-1.5 w-52 overflow-hidden rounded-full bg-white/55 shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#ff2a85] via-[#ff6fb1] to-[#e11d74] transition-transform duration-200 ease-out origin-left"
            style={{ transform: `scaleX(${Math.max(0.08, Math.min(1, progress))})` }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
