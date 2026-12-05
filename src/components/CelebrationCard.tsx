import { motion } from 'motion/react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { TeddyBear3D } from './TeddyBear3D';
import { DecorativeRoseSvg } from './DecorativeRoseSvg';
import { CreatorCredit } from './CreatorCredit';

interface CelebrationCardProps {
  onMoreHearts: () => void;
  onReplay: () => void;
  onTeddyBoop: (clientX: number, clientY: number) => void;
}

export function CelebrationCard({
  onMoreHearts,
  onReplay,
  onTeddyBoop,
}: CelebrationCardProps) {
  return (
    <motion.section
      key="celebration-card"
      data-testid="celebration-card"
      aria-labelledby="celebration-heading"
      initial={{ opacity: 0.92, scale: 0.88, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 280, damping: 20 }}
      className="romantic-glass-card celebration-card-shell relative text-center"
    >
      {/* Top specular shimmer highlight */}
      <div
        aria-hidden="true"
        className="celebration-card-gloss pointer-events-none absolute -top-px h-[2px] rounded-full bg-gradient-to-r from-transparent via-white to-transparent"
      />

      {/* Blooming animated corner roses */}
      <div className="celebration-rose-tl pointer-events-none absolute">
        <DecorativeRoseSvg className="celebration-rose-top-svg" />
      </div>
      <div className="celebration-rose-tr pointer-events-none absolute scale-x-[-1]">
        <DecorativeRoseSvg className="celebration-rose-top-svg" />
      </div>
      <div className="celebration-rose-bottom celebration-rose-bl pointer-events-none absolute rotate-12">
        <DecorativeRoseSvg className="celebration-rose-bottom-svg" />
      </div>
      <div className="celebration-rose-bottom celebration-rose-br pointer-events-none absolute -rotate-12 scale-x-[-1]">
        <DecorativeRoseSvg className="celebration-rose-bottom-svg" />
      </div>

      {/* Quiet joyful unboxed kicker */}
      <p className="celebration-kicker font-semibold text-[#c2185b]">
        Forever &amp; Always · You Said Yes
      </p>

      {/* Ecstatic bouncing 3D Teddy Bear with glowing rose-gold halo */}
      <div className="celebration-teddy-wrap flex justify-center">
        <TeddyBear3D
          mood="celebrating"
          sizeClassName="celebration-teddy-stage"
          onBoop={onTeddyBoop}
        />
      </div>

      {/* Required Primary Celebration Message */}
      <h1
        id="celebration-heading"
        className="celebration-heading font-display font-bold leading-tight tracking-tight [text-wrap:balance]"
      >
        <span className="text-romantic-shimmer">YAYYYY! YOU JUST MADE MY WORLD MORE BEAUTIFUL!</span>{' '}
        <span className="inline-block" style={{ color: '#ff2a85' }}>💗</span>
      </h1>

      {/* Delicate rose divider */}
      <div
        aria-hidden="true"
        className="celebration-divider mx-auto h-px bg-gradient-to-r from-transparent via-pink-400/75 to-transparent"
      />

      {/* Required Sweet Secondary Message */}
      <p className="celebration-subtext mx-auto max-w-md font-medium text-[#6b153c] [text-wrap:balance]">
        Every little moment with you would be special. Here&apos;s to our beautiful story! 🌷
      </p>

      {/* Interactive celebration controls */}
      <div className="celebration-actions flex flex-wrap items-center justify-center">
        <button
          type="button"
          data-testid="more-hearts-button"
          onClick={(e) => {
            e.stopPropagation();
            onMoreHearts();
          }}
          className="btn-yes-radiant celebration-btn-primary flex items-center rounded-full font-bold text-white whitespace-nowrap shrink-0"
        >
          <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>Send More Hearts 💗</span>
        </button>

        <button
          type="button"
          data-testid="replay-button"
          onClick={(e) => {
            e.stopPropagation();
            onReplay();
          }}
          className="btn-no-frosted celebration-btn-secondary flex items-center rounded-full font-semibold transition-transform duration-150 hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Replay</span>
        </button>
      </div>

      <CreatorCredit variant="card" tone="rose" />
    </motion.section>
  );
}
