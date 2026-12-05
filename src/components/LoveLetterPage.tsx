import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Heart, Mail, Sparkles } from 'lucide-react';
import {
  CREATOR_NAME,
  FAVOURITE_REAL_NAME,
  FAVOURITE_SPECIAL_NAME,
  LOVE_LETTER_PAGE_HEADING,
  LOVE_LETTER_PAGE_SUBTITLE,
  LOVE_LETTER_PARAGRAPHS,
  LOVE_LETTER_POSTSCRIPT,
  LOVE_LETTER_SALUTATION,
  LOVE_LETTER_SIGNATURE_NAME,
  LOVE_LETTER_SIGNATURE_PREFIX,
  LOVE_LETTER_TITLE,
} from '../data/loveLetterContent';
import { TeddyBear3D } from './TeddyBear3D';
import { DecorativeRoseSvg } from './DecorativeRoseSvg';
import { FallingRosePetals } from './FallingRosePetals';
import { CreatorCredit } from './CreatorCredit';

type EnvelopeStage = 'sealed' | 'opening' | 'opened';

interface LoveLetterPageProps {
  onBackToGallery: () => void;
  onContinueToFinal: () => void;
  onEnvelopeOpen: (clientX: number, clientY: number) => void;
  onTeddyBoop: (clientX: number, clientY: number) => void;
}

const OPENING_HEARTS = [
  { id: 1, left: '18%', delay: '0ms', size: 15 },
  { id: 2, left: '34%', delay: '110ms', size: 19 },
  { id: 3, left: '50%', delay: '45ms', size: 22 },
  { id: 4, left: '66%', delay: '150ms', size: 18 },
  { id: 5, left: '82%', delay: '85ms', size: 14 },
  { id: 6, left: '42%', delay: '230ms', size: 15 },
  { id: 7, left: '58%', delay: '260ms', size: 16 },
] as const;

const EDGE_HEARTS = [
  { id: 'l1', side: 'left', top: '16%', delay: '0s', duration: '5.4s', size: 13 },
  { id: 'l2', side: 'left', top: '48%', delay: '1.8s', duration: '6.1s', size: 11 },
  { id: 'l3', side: 'left', top: '78%', delay: '0.9s', duration: '5.8s', size: 14 },
  { id: 'r1', side: 'right', top: '22%', delay: '1.2s', duration: '5.6s', size: 12 },
  { id: 'r2', side: 'right', top: '56%', delay: '2.5s', duration: '6.3s', size: 14 },
  { id: 'r3', side: 'right', top: '82%', delay: '0.4s', duration: '5.5s', size: 11 },
] as const;

function CornerFlourishSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    >
      <path
        d="M8 54 C8 28, 22 10, 54 8"
        stroke="rgba(244,114,182,0.52)"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M14 50 C14 31, 26 16, 48 14"
        stroke="rgba(255,158,205,0.45)"
        strokeWidth="0.9"
        strokeDasharray="2 3"
        strokeLinecap="round"
      />
      {/* Delicate tiny corner blossom */}
      <circle cx="17" cy="17" r="3.2" fill="#ffc2df" />
      <circle cx="13.8" cy="19.8" r="2.8" fill="#ff9cc9" />
      <circle cx="20.4" cy="14" r="2.8" fill="#ff9cc9" />
      <circle cx="17" cy="17" r="1.4" fill="#ff3b93" />
      {/* Tiny leaves */}
      <path d="M24 14 C27 10, 32 10, 33 12.5 C30 14, 27 15, 24 14 Z" fill="rgba(244,114,182,0.45)" />
      <path d="M13 24 C9.5 27, 9.5 32, 12 33 C14 30, 14.5 27, 13 24 Z" fill="rgba(244,114,182,0.45)" />
    </svg>
  );
}

export function LoveLetterPage({
  onBackToGallery,
  onContinueToFinal,
  onEnvelopeOpen,
  onTeddyBoop,
}: LoveLetterPageProps) {
  const [stage, setStage] = useState<EnvelopeStage>('sealed');
  const [showBurstHearts, setShowBurstHearts] = useState(false);
  const openTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  const handleOpenEnvelope = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (stage !== 'sealed') return;

      const rect = e.currentTarget.getBoundingClientRect();
      const cx = e.clientX || rect.left + rect.width / 2;
      const cy = e.clientY || rect.top + rect.height / 2;

      setStage('opening');
      setShowBurstHearts(true);
      onEnvelopeOpen(cx, cy);

      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      openTimerRef.current = window.setTimeout(() => {
        setStage('opened');
      }, 780);

      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = window.setTimeout(() => {
        setShowBurstHearts(false);
      }, 1900);
    },
    [onEnvelopeOpen, stage],
  );

  const handleRefoldEnvelope = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    setStage('sealed');
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <motion.div
      ref={scrollContainerRef}
      key="love-letter-page"
      data-testid="love-letter-page"
      data-envelope-stage={stage}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-10 overflow-y-auto overflow-x-hidden overscroll-y-contain"
    >
      {/* Slowly falling soft rose petals drifting over the dreamy pink sky */}
      <FallingRosePetals />

      {/* Slim sticky navigation bar matching the Scratch Gallery (keeps mobile sticky total well under 15%) */}
      <header className="scratch-topbar sticky top-0 z-30 w-full">
        <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-3 px-3.5 py-2 sm:px-6 sm:py-2.5">
          <button
            type="button"
            data-testid="letter-back-button"
            onClick={(e) => {
              e.stopPropagation();
              onBackToGallery();
            }}
            aria-label="Back to scratch memories gallery"
            className="scratch-back-btn flex items-center gap-1.5 rounded-full font-semibold text-[#831843] transition-transform duration-150 hover:scale-[1.03] active:scale-95 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Back to Memories</span>
            <span className="sm:hidden">Memories</span>
          </button>

          {/* Clean unboxed destination text (zero static pills) */}
          <p className="scratch-progress-text font-semibold text-[#6b153c] whitespace-nowrap shrink-0 truncate">
            For {FAVOURITE_REAL_NAME} · {FAVOURITE_SPECIAL_NAME} 💗
          </p>
        </div>
        <div aria-hidden="true" className="h-[2px] w-full bg-gradient-to-r from-[#ff9ec7]/50 via-[#ff2a85] to-[#ff9ec7]/50" />
      </header>

      <main className="relative z-20 mx-auto flex min-h-[calc(100dvh-52px)] w-full max-w-[820px] flex-col items-center px-4 pt-5 pb-28 sm:px-6 sm:pt-8 sm:pb-32 lg:pt-10">
        {/* Top Hero Header */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="letter-hero-header mx-auto w-full text-center"
        >
          <p className="scratch-hero-kicker font-semibold text-[#9d174d]/90">
            A Handwritten Note From {CREATOR_NAME}
          </p>

          <h1
            id="love-letter-heading"
            className="letter-hero-title font-display font-bold leading-tight tracking-tight [text-wrap:balance]"
          >
            <span className="text-romantic-shimmer">
              {LOVE_LETTER_PAGE_HEADING.replace(' 💗', '')}
            </span>{' '}
            <span className="inline-block" style={{ color: '#ff2a85' }}>💗</span>
          </h1>

          <p className="letter-hero-subtitle mx-auto max-w-lg font-display italic font-medium text-[#5c1234] [text-wrap:balance]">
            {LOVE_LETTER_PAGE_SUBTITLE}
          </p>
        </motion.section>

        {/* Single persistent 3D Teddy Bear holding a sealed love letter (never remounts on envelope open) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="letter-teddy-wrap relative z-10 flex flex-col items-center"
        >
          <TeddyBear3D
            mood={stage === 'opened' ? 'hoverYes' : stage === 'opening' ? 'celebrating' : 'idle'}
            heldItem="letter"
            sizeClassName="letter-teddy-stage"
            onBoop={onTeddyBoop}
          />
        </motion.div>

        {/* Interactive Stage: Sealed / Opening Animated 3D Envelope  -->  Handwritten Bengali Love Letter */}
        <div className="relative flex w-full flex-col items-center">
          {/* Floating pink hearts rising during the envelope opening animation */}
          {showBurstHearts && (
            <div aria-hidden="true" className="pointer-events-none absolute -top-6 inset-x-0 z-30 h-52 overflow-visible">
              {OPENING_HEARTS.map((h) => (
                <span
                  key={h.id}
                  className="letter-open-heart absolute bottom-6"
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

          <AnimatePresence mode="wait">
            {stage !== 'opened' ? (
              <motion.section
                key="envelope-stage"
                aria-label="Sealed love letter envelope"
                initial={{ opacity: 0, y: 18, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -24, scale: 0.96 }}
                transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
                className="flex w-full flex-col items-center"
              >
                <button
                  type="button"
                  data-testid="envelope-button"
                  onClick={handleOpenEnvelope}
                  aria-label={`Open love letter from ${CREATOR_NAME} to ${FAVOURITE_REAL_NAME}`}
                  aria-expanded={stage !== 'sealed'}
                  className={`love-envelope-btn group relative mx-auto block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff2a85] ${
                    stage === 'opening' ? 'is-opening' : ''
                  }`}
                >
                  {/* Soft ambient neon-pink halo behind the envelope */}
                  <span
                    aria-hidden="true"
                    className="love-envelope-aura pointer-events-none absolute -inset-5 rounded-[34px]"
                  />

                  {/* 3D Perspective Envelope Body */}
                  <div className="love-envelope-shell relative overflow-visible">
                    {/* Back pocket surface */}
                    <div className="love-envelope-back absolute inset-0 rounded-[20px]" />

                    {/* Inner folded stationery peek sliding upward as flap opens */}
                    <div className="love-envelope-peek absolute left-[7%] right-[7%] top-[10%] bottom-[12%] flex flex-col items-center justify-start rounded-[14px] px-4 pt-4 text-center">
                      <span className="font-display text-xs italic font-semibold text-[#be185d] sm:text-sm">
                        To {FAVOURITE_REAL_NAME} 🌷
                      </span>
                      <span className="font-bengali mt-1.5 text-[11px] font-medium text-[#5c1234]/85 sm:text-xs">
                        {LOVE_LETTER_SALUTATION}
                      </span>
                      <span
                        aria-hidden="true"
                        className="mt-2.5 h-px w-3/4 bg-gradient-to-r from-transparent via-pink-300/80 to-transparent"
                      />
                      <span
                        aria-hidden="true"
                        className="mt-2 h-px w-2/3 bg-gradient-to-r from-transparent via-pink-200/80 to-transparent"
                      />
                    </div>

                    {/* Front left/right/bottom envelope folds (crisp layered SVG so aspect ratio is always spotless) */}
                    <svg
                      viewBox="0 0 360 232"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      className="love-envelope-front pointer-events-none absolute inset-0 h-full w-full rounded-[20px]"
                    >
                      <defs>
                        <linearGradient id="env-side-l" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#fff3f9" />
                          <stop offset="100%" stopColor="#ffd7ea" />
                        </linearGradient>
                        <linearGradient id="env-side-r" x1="1" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#fff0f7" />
                          <stop offset="100%" stopColor="#ffd0e6" />
                        </linearGradient>
                        <linearGradient id="env-bottom" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ffe5f1" />
                          <stop offset="100%" stopColor="#ffc8e2" />
                        </linearGradient>
                      </defs>
                      {/* Left triangular fold */}
                      <polygon points="0,0 184,122 0,232" fill="url(#env-side-l)" />
                      {/* Right triangular fold */}
                      <polygon points="360,0 176,122 360,232" fill="url(#env-side-r)" />
                      {/* Bottom triangular fold */}
                      <polygon points="0,232 180,104 360,232" fill="url(#env-bottom)" />
                      {/* Delicate white inner fold seam highlights */}
                      <polyline
                        points="2,230 180,105 358,230"
                        fill="none"
                        stroke="rgba(255,255,255,0.86)"
                        strokeWidth="1.6"
                      />
                      <line x1="2" y1="2" x2="178" y2="120" stroke="rgba(244,114,182,0.28)" strokeWidth="1" />
                      <line x1="358" y1="2" x2="182" y2="120" stroke="rgba(244,114,182,0.28)" strokeWidth="1" />
                      {/* Stitched rose-gold frame accents */}
                      <rect
                        x="10"
                        y="10"
                        width="340"
                        height="212"
                        rx="14"
                        fill="none"
                        stroke="rgba(244,114,182,0.36)"
                        strokeWidth="1.1"
                        strokeDasharray="4 4"
                      />
                    </svg>

                    {/* Addressee inscription on lower pocket */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-[6] flex flex-col items-center sm:bottom-5">
                      <span className="font-display text-sm italic font-semibold text-[#7d1846] sm:text-base">
                        For {FAVOURITE_REAL_NAME}
                      </span>
                      <span className="mt-0.5 text-[10px] font-semibold tracking-[0.12em] text-[#be185d]/75 sm:text-[11px]">
                        From {CREATOR_NAME}
                      </span>
                    </div>

                    {/* Corner decorative tiny roses on the envelope */}
                    <div className="pointer-events-none absolute -top-3.5 -left-3.5 z-20">
                      <DecorativeRoseSvg className="h-9 w-9 sm:h-11 sm:w-11" />
                    </div>
                    <div className="pointer-events-none absolute -top-3.5 -right-3.5 z-20 scale-x-[-1]">
                      <DecorativeRoseSvg className="h-9 w-9 sm:h-11 sm:w-11" />
                    </div>

                    {/* Top hinged 3D triangular flap */}
                    <div className="love-envelope-flap pointer-events-none absolute inset-x-0 top-0 z-10 h-[58%]">
                      <svg viewBox="0 0 360 135" preserveAspectRatio="none" className="h-full w-full drop-shadow-[0_6px_12px_rgba(190,24,93,0.18)]">
                        <defs>
                          <linearGradient id="env-flap-grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#ffffff" />
                            <stop offset="65%" stopColor="#ffe8f3" />
                            <stop offset="100%" stopColor="#ffcce4" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M4,0 L356,0 C358,0 360,2 360,4 L189,128 C184,132 176,132 171,128 L0,4 C0,2 2,0 4,0 Z"
                          fill="url(#env-flap-grad)"
                          stroke="rgba(255,255,255,0.92)"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M18,8 L180,118 L342,8"
                          fill="none"
                          stroke="rgba(244,114,182,0.34)"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                      </svg>
                    </div>

                    {/* Glossy crimson-pink embossed Wax Heart Seal */}
                    <div className="love-wax-seal pointer-events-none absolute left-1/2 top-[48%] z-20 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full sm:h-16 sm:w-16">
                      <Heart className="h-6 w-6 fill-white text-white drop-shadow-[0_2px_4px_rgba(131,24,67,0.35)] sm:h-7 sm:w-7" />
                    </div>
                  </div>
                </button>

                {/* Crisp invitation text + button cue */}
                <p className="mt-5 text-center text-sm font-semibold text-white drop-shadow-[0_2px_10px_rgba(157,23,77,0.45)] sm:mt-6 sm:text-[15px]">
                  {stage === 'opening'
                    ? 'Opening your letter with love... ✨'
                    : 'Click the envelope to open your love letter 💌'}
                </p>
              </motion.section>
            ) : (
              <motion.article
                key="opened-letter-sheet"
                data-testid="love-letter-card"
                aria-labelledby="love-letter-paper-title"
                initial={{ opacity: 0, y: 68, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 36, scale: 0.95 }}
                transition={{ duration: 0.68, ease: [0.16, 1, 0.3, 1] }}
                className="love-letter-paper relative w-full max-w-[668px] text-left"
              >
                {/* Subtle drifting heart particles around the OUTER edges of the paper (never blocking text) */}
                <div aria-hidden="true" className="pointer-events-none hidden sm:block">
                  {EDGE_HEARTS.map((eh) => (
                    <span
                      key={eh.id}
                      className="letter-edge-heart absolute select-none text-[#ff2a85]/70"
                      style={{
                        top: eh.top,
                        [eh.side]: '-26px',
                        fontSize: `${eh.size}px`,
                        animationDelay: eh.delay,
                        animationDuration: eh.duration,
                      }}
                    >
                      ♥
                    </span>
                  ))}
                </div>

                {/* Soft glowing inner double border */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2.5 rounded-[18px] border border-pink-300/45 sm:inset-3.5 sm:rounded-[22px]"
                />

                {/* Delicate floral corner ornaments */}
                <CornerFlourishSvg className="absolute top-3 left-3 h-10 w-10 sm:top-4 sm:left-4 sm:h-14 sm:w-14" />
                <CornerFlourishSvg className="absolute top-3 right-3 h-10 w-10 scale-x-[-1] sm:top-4 sm:right-4 sm:h-14 sm:w-14" />
                <CornerFlourishSvg className="absolute bottom-3 left-3 h-10 w-10 scale-y-[-1] sm:bottom-4 sm:left-4 sm:h-14 sm:w-14" />
                <CornerFlourishSvg className="absolute bottom-3 right-3 h-10 w-10 scale-[-1] sm:bottom-4 sm:right-4 sm:h-14 sm:w-14" />

                {/* Blooming animated top corner roses */}
                <div className="pointer-events-none absolute -top-4 -left-3 sm:-top-5 sm:-left-4">
                  <DecorativeRoseSvg className="h-9 w-9 sm:h-12 sm:w-12" />
                </div>
                <div className="pointer-events-none absolute -top-4 -right-3 scale-x-[-1] sm:-top-5 sm:-right-4">
                  <DecorativeRoseSvg className="h-9 w-9 sm:h-12 sm:w-12" />
                </div>

                {/* Letter Header */}
                <header className="relative z-10 text-center">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#be185d]/80 sm:text-xs">
                    Sealed With Love · {FAVOURITE_REAL_NAME} ({FAVOURITE_SPECIAL_NAME})
                  </p>

                  <h2
                    id="love-letter-paper-title"
                    className="letter-paper-title font-display mt-2 font-bold leading-snug text-[#6b1138] [text-wrap:balance]"
                  >
                    {LOVE_LETTER_TITLE}
                  </h2>

                  <div
                    aria-hidden="true"
                    className="mx-auto mt-3.5 mb-5 flex items-center justify-center gap-3 sm:mt-4 sm:mb-7"
                  >
                    <span className="h-px w-16 bg-gradient-to-r from-transparent to-pink-400/70 sm:w-24" />
                    <span className="text-xs text-[#ff2a85]">♥</span>
                    <span className="h-px w-16 bg-gradient-to-l from-transparent to-pink-400/70 sm:w-24" />
                  </div>
                </header>

                {/* Exact Bengali Love Letter Body with gentle, readable entrance */}
                <div
                  lang="bn"
                  data-testid="love-letter-body"
                  className="letter-paper-body font-bengali relative z-10 space-y-4 text-[#3b0f22] sm:space-y-5"
                >
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                    className="letter-salutation font-semibold text-[#831843]"
                  >
                    {LOVE_LETTER_SALUTATION}
                  </motion.p>

                  {LOVE_LETTER_PARAGRAPHS.map((paragraph, index) => (
                    <motion.p
                      key={index}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.44,
                        delay: Math.min(0.14 + index * 0.065, 0.9),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={
                        index === 8
                          ? 'pt-1 font-semibold italic text-[#7a1641]'
                          : 'font-normal'
                      }
                    >
                      {paragraph}
                    </motion.p>
                  ))}
                </div>

                {/* Hairline divider before signature */}
                <div
                  aria-hidden="true"
                  className="relative z-10 mx-auto my-6 h-px w-2/3 bg-gradient-to-r from-transparent via-pink-300/80 to-transparent sm:my-7"
                />

                {/* Handwritten-style Signature Block */}
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.48, delay: 0.85, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-10 text-right"
                >
                  <p lang="bn" className="font-bengali text-base font-medium text-[#7a1641] sm:text-lg">
                    {LOVE_LETTER_SIGNATURE_PREFIX}
                  </p>
                  <p className="font-display text-romantic-shimmer mt-0.5 text-2xl font-bold italic tracking-tight sm:text-3xl">
                    {LOVE_LETTER_SIGNATURE_NAME}
                  </p>
                </motion.div>

                {/* Poetic Closing Quote */}
                <motion.blockquote
                  lang="bn"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.96, ease: [0.16, 1, 0.3, 1] }}
                  className="font-bengali relative z-10 mt-6 border-t border-b border-pink-200/75 py-3.5 text-center text-[14.5px] font-medium italic leading-relaxed text-[#6b153c] [text-wrap:balance] sm:mt-7 sm:py-4 sm:text-[16px]"
                >
                  {LOVE_LETTER_POSTSCRIPT}
                </motion.blockquote>

                {/* Bottom Action Controls */}
                <div className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-3 sm:mt-8">
                  <button
                    type="button"
                    data-testid="continue-final-button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onContinueToFinal();
                    }}
                    className="btn-yes-radiant celebration-btn-primary flex items-center rounded-full font-bold text-white whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>Final Surprise 💗</span>
                  </button>

                  <button
                    type="button"
                    data-testid="refold-envelope-button"
                    onClick={handleRefoldEnvelope}
                    className="btn-no-frosted celebration-btn-secondary flex items-center rounded-full font-semibold transition-transform duration-150 hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Fold Envelope</span>
                  </button>
                </div>
              </motion.article>
            )}
          </AnimatePresence>
        </div>

        {/* Minimal glowing creator credit at bottom of the Love Letter Page */}
        <CreatorCredit variant="inline" tone="light" />
      </main>
    </motion.div>
  );
}
