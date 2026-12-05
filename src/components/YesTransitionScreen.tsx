import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { TeddyBear3D } from './TeddyBear3D';
import { DecorativeRoseSvg } from './DecorativeRoseSvg';
import { FAVOURITE_PERSON_NAME } from '../data/isuRaatPhotos';

interface YesTransitionScreenProps {
  /** Automatically opens the Scratch Photo Surprise page after the cinematic beat */
  durationMs?: number;
  onContinue: () => void;
  onTeddyBoop: (clientX: number, clientY: number) => void;
}

export function YesTransitionScreen({
  durationMs = 3400,
  onContinue,
  onTeddyBoop,
}: YesTransitionScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onContinue();
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, onContinue]);

  return (
    <motion.section
      key="yes-transition-card"
      data-testid="yes-transition-card"
      aria-labelledby="yes-transition-heading"
      initial={{ opacity: 0.9, scale: 0.88, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 1.04, y: -16 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="romantic-glass-card celebration-card-shell relative text-center"
    >
      {/* Top specular highlight */}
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
        Forever &amp; Always · {FAVOURITE_PERSON_NAME}
      </p>

      {/* Cute animated 3D Teddy Bear holding a glowing heart */}
      <div className="celebration-teddy-wrap flex justify-center">
        <TeddyBear3D
          mood="celebrating"
          sizeClassName="celebration-teddy-stage"
          onBoop={onTeddyBoop}
        />
      </div>

      {/* Required heading */}
      <motion.h1
        id="yes-transition-heading"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
        className="celebration-heading font-display font-bold leading-tight tracking-tight [text-wrap:balance]"
      >
        <span className="text-romantic-shimmer">YAY! YOU SAID YES!</span>{' '}
        <span className="inline-block" style={{ color: '#ff2a85' }}>💗</span>
      </motion.h1>

      {/* Hairline rose divider */}
      <div
        aria-hidden="true"
        className="celebration-divider mx-auto h-px bg-gradient-to-r from-transparent via-pink-400/75 to-transparent"
      />

      {/* Required personalized subtitle appearing smoothly */}
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
        className="celebration-subtext mx-auto max-w-md font-display italic font-semibold text-[#6b153c] [text-wrap:balance]"
      >
        {FAVOURITE_PERSON_NAME}, I have a little surprise for you...
      </motion.p>

      {/* Smooth animated progress track leading into the Scratch Photo Surprise Page */}
      <div className="mx-auto mt-4 h-1.5 w-44 overflow-hidden rounded-full bg-pink-200/80 sm:mt-5 sm:w-52">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: durationMs / 1000, ease: 'easeInOut' }}
          className="h-full origin-left rounded-full bg-gradient-to-r from-[#ff1e7a] via-[#ff62a9] to-[#ff1e7a]"
        />
      </div>

      {/* Optional immediate button in case visitor taps right away */}
      <div className="celebration-actions flex items-center justify-center">
        <button
          type="button"
          data-testid="open-surprise-button"
          onClick={(e) => {
            e.stopPropagation();
            onContinue();
          }}
          className="btn-yes-radiant celebration-btn-primary flex items-center rounded-full font-bold text-white whitespace-nowrap shrink-0"
        >
          <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>Open Surprise 💗</span>
        </button>
      </div>
    </motion.section>
  );
}
