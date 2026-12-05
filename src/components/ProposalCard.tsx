import { forwardRef, useRef, type RefObject } from 'react';
import { motion } from 'motion/react';
import { TeddyBear3D } from './TeddyBear3D';
import type { TeddyMood } from '../utils/runaway';

interface ProposalCardProps {
  teddyMood: TeddyMood;
  reactionText: string | null;
  escapeCount: number;
  noEscaped: boolean;
  yesButtonRef: RefObject<HTMLButtonElement | null>;
  onYesClick: (clientX: number, clientY: number) => void;
  onYesHoverChange: (hovering: boolean) => void;
  onNoEscape: (pointerX?: number, pointerY?: number, originRect?: DOMRect) => void;
  onTeddyBoop: (clientX: number, clientY: number) => void;
}

export const ProposalCard = forwardRef<HTMLElement, ProposalCardProps>(function ProposalCard(
  {
    teddyMood,
    reactionText,
    escapeCount,
    noEscaped,
    yesButtonRef,
    onYesClick,
    onYesHoverChange,
    onNoEscape,
    onTeddyBoop,
  },
  ref,
) {
  const inlineNoRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<number>(0);

  /**
   * Fires the NO button runaway escape while deduplicating simultaneous
   * synthetic browser events fired from a single user gesture (within 55ms).
   */
  const fireEscape = (pointerX?: number, pointerY?: number) => {
    const now = performance.now();
    if (now - lastTriggerRef.current < 55) return;
    lastTriggerRef.current = now;
    const rect = inlineNoRef.current?.getBoundingClientRect();
    onNoEscape(pointerX, pointerY, rect);
  };

  // Subtle inviting warmth boost on YES button after playful escapes (capped gently so card never overflows)
  const isNarrow = typeof window !== 'undefined' && window.innerWidth <= 767;
  const yesScaleBoost = 1 + Math.min(escapeCount, isNarrow ? 4 : 6) * (isNarrow ? 0.014 : 0.018);

  return (
    <section
      ref={ref}
      aria-labelledby="proposal-heading"
      data-testid="proposal-card"
      className="romantic-glass-card proposal-card-shell relative text-center"
    >
      {/* Subtle luminous corner gloss reflection */}
      <div
        aria-hidden="true"
        className="proposal-card-gloss pointer-events-none absolute -top-px h-[2px] rounded-full bg-gradient-to-r from-transparent via-white to-transparent opacity-95"
      />

      {/* Quiet delicate unboxed romantic kicker */}
      <p className="proposal-kicker font-semibold text-[#b81d60]/85 whitespace-nowrap">
        For Lisa · Isu Raat
      </p>

      {/* Main Required Heading */}
      <h1
        id="proposal-heading"
        className="proposal-heading font-display font-bold leading-tight tracking-tight [text-wrap:balance]"
      >
        <span className="text-romantic-shimmer">Hey, My Special Person!</span>{' '}
        <span className="inline-block" style={{ color: '#ff2a85' }}>💗</span>
      </h1>

      {/* Required Subtitle */}
      <p className="proposal-subtitle font-medium text-[#7d244b]">
        I have something special to ask you...
      </p>

      {/* Interactive 3D Animated Teddy Bear Holding a Glowing Heart */}
      <div className="proposal-teddy-wrap relative flex flex-col items-center">
        <TeddyBear3D
          mood={teddyMood}
          sizeClassName="proposal-teddy-stage"
          onBoop={onTeddyBoop}
        />

        {/* Fixed-height playful reaction line (zero layout shift!) */}
        <div className="proposal-reaction-row flex items-center justify-center overflow-hidden">
          {reactionText ? (
            <motion.p
              key={`${escapeCount}-${reactionText}`}
              initial={{ opacity: 0, y: 6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              data-testid="teddy-reaction"
              aria-live="polite"
              className="proposal-reaction-text font-semibold text-[#c2185b] whitespace-nowrap truncate max-w-full"
            >
              {reactionText}
            </motion.p>
          ) : (
            <span className="proposal-reaction-hint font-medium text-[#9d174d]/55">
              Tap the teddy bear to give a boop
            </span>
          )}
        </div>
      </div>

      {/* Hairline luminous rose divider */}
      <div
        aria-hidden="true"
        className="proposal-divider mx-auto h-px bg-gradient-to-r from-transparent via-pink-300/80 to-transparent"
      />

      {/* Prominent Required Proposal Question */}
      <h2 className="proposal-question font-display font-bold leading-snug text-[#4a0e29] [text-wrap:balance]">
        Will You Be Mine Forever? 💍💗
      </h2>

      {/* Action Buttons: YES stays stationary; NO launches out across the viewport on first attempt */}
      <div className="proposal-actions flex items-center justify-center">
        <button
          ref={yesButtonRef}
          type="button"
          data-testid="yes-button"
          onClick={(e) => {
            e.stopPropagation();
            onYesClick(e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight / 2);
          }}
          onPointerEnter={() => onYesHoverChange(true)}
          onPointerLeave={() => onYesHoverChange(false)}
          onFocus={() => onYesHoverChange(true)}
          onBlur={() => onYesHoverChange(false)}
          style={{ transform: yesScaleBoost > 1 ? `scale(${yesScaleBoost.toFixed(3)})` : undefined }}
          className="btn-yes-radiant proposal-btn-yes rounded-full font-bold tracking-wide text-white whitespace-nowrap shrink-0"
        >
          YES 💗
        </button>

        {!noEscaped ? (
          <button
            ref={inlineNoRef}
            type="button"
            data-testid="no-button"
            aria-label="NO — playful runaway button"
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') {
                fireEscape(e.clientX, e.clientY);
              }
            }}
            onMouseEnter={(e) => {
              fireEscape(e.clientX, e.clientY);
            }}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              fireEscape(e.clientX, e.clientY);
            }}
            onTouchStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const touch = e.touches[0];
              fireEscape(touch?.clientX, touch?.clientY);
            }}
            onFocus={() => {
              fireEscape(undefined, undefined);
            }}
            onClick={(e) => {
              // CRITICAL: NEVER register a NO selection or rejection message
              e.preventDefault();
              e.stopPropagation();
              fireEscape(e.clientX || undefined, e.clientY || undefined);
            }}
            className="btn-no-frosted proposal-btn-no rounded-full font-semibold tracking-wide whitespace-nowrap shrink-0"
          >
            NO 🙈
          </button>
        ) : (
          <span
            aria-hidden="true"
            className="proposal-btn-no-spacer inline-block shrink-0"
          />
        )}
      </div>
    </section>
  );
});
