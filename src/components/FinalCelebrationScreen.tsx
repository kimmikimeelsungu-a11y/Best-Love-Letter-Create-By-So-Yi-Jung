import { motion } from 'motion/react';
import { Mail, RotateCcw, Sparkles } from 'lucide-react';
import {
  FAVOURITE_REAL_NAME,
  FAVOURITE_SPECIAL_NAME,
  FINAL_SCREEN_MESSAGE,
} from '../data/loveLetterContent';
import { TeddyBear3D } from './TeddyBear3D';
import { DecorativeRoseSvg } from './DecorativeRoseSvg';
import { CreatorCredit } from './CreatorCredit';

interface FinalCelebrationScreenProps {
  onMoreHearts: () => void;
  onReadLetterAgain: () => void;
  onReplay: () => void;
  onTeddyBoop: (clientX: number, clientY: number) => void;
}

export function FinalCelebrationScreen({
  onMoreHearts,
  onReadLetterAgain,
  onReplay,
  onTeddyBoop,
}: FinalCelebrationScreenProps) {
  return (
    <motion.section
      key="final-celebration-card"
      data-testid="final-celebration-card"
      aria-labelledby="final-celebration-heading"
      initial={{ opacity: 0, scale: 0.9, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: -12 }}
      transition={{ type: 'spring', stiffness: 250, damping: 22 }}
      className="romantic-glass-card final-celebration-shell relative text-center"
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
        Always Special · {FAVOURITE_REAL_NAME} ({FAVOURITE_SPECIAL_NAME})
      </p>

      {/* Joyful 3D Teddy Bear holding a glowing heart */}
      <div className="celebration-teddy-wrap flex justify-center">
        <TeddyBear3D
          mood="celebrating"
          sizeClassName="celebration-teddy-stage"
          onBoop={onTeddyBoop}
        />
      </div>

      {/* Exact Required Final Romantic Screen Message */}
      <h1
        id="final-celebration-heading"
        className="final-celebration-heading font-display font-bold leading-snug tracking-tight [text-wrap:balance]"
      >
        <span className="text-romantic-shimmer">
          {FINAL_SCREEN_MESSAGE.replace(' 💗', '')}
        </span>{' '}
        <span className="inline-block" style={{ color: '#ff2a85' }}>💗</span>
      </h1>

      {/* Delicate rose divider */}
      <div
        aria-hidden="true"
        className="celebration-divider mx-auto h-px bg-gradient-to-r from-transparent via-pink-400/75 to-transparent"
      />

      {/* Interactive action controls */}
      <div className="celebration-actions flex flex-wrap items-center justify-center">
        <button
          type="button"
          data-testid="final-more-hearts-button"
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
          data-testid="read-letter-again-button"
          onClick={(e) => {
            e.stopPropagation();
            onReadLetterAgain();
          }}
          className="btn-no-frosted celebration-btn-secondary flex items-center rounded-full font-semibold transition-transform duration-150 hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
        >
          <Mail className="h-3.5 w-3.5" />
          <span>Read Letter</span>
        </button>

        <button
          type="button"
          data-testid="final-replay-button"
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

      {/* Required Creator Credit directly below the final screen message */}
      <CreatorCredit variant="card" tone="rose" />
    </motion.section>
  );
}
