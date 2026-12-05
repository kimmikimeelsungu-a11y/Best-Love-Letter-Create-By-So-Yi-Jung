import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ChevronLeft, ChevronRight, Mail, Sparkles, X } from 'lucide-react';
import {
  FAVOURITE_PERSON_NAME,
  ISU_RAAT_PHOTOS,
  type MemoryPhoto,
} from '../data/isuRaatPhotos';
import { ALL_REVEALED_DELAY_MS } from '../data/loveLetterContent';
import { formatLetterCountdownLabel } from '../utils/loveLetterFlow';
import { formatRevealProgress } from '../utils/scratchMath';
import { ScratchPhotoCard } from './ScratchPhotoCard';
import { TeddyBear3D } from './TeddyBear3D';
import { DecorativeRoseSvg } from './DecorativeRoseSvg';
import { CreatorCredit } from './CreatorCredit';

interface ScratchSurprisePageProps {
  revealedSerials: ReadonlySet<number>;
  letterCountdownSec: number | null;
  isFadingToLetter: boolean;
  onRevealMemory: (serial: number, rect: DOMRect | null) => void;
  onScratchSparkle: (clientX: number, clientY: number) => void;
  onOpenLoveLetter: () => void;
  onBackToProposal: () => void;
  onMoreHearts: () => void;
  onTeddyBoop: (clientX: number, clientY: number) => void;
}

export function ScratchSurprisePage({
  revealedSerials,
  letterCountdownSec,
  isFadingToLetter,
  onRevealMemory,
  onScratchSparkle,
  onOpenLoveLetter,
  onBackToProposal,
  onMoreHearts,
  onTeddyBoop,
}: ScratchSurprisePageProps) {
  const [lightboxPhoto, setLightboxPhoto] = useState<MemoryPhoto | null>(null);

  const totalCount = ISU_RAAT_PHOTOS.length;
  const revealedCount = revealedSerials.size;
  const allRevealed = revealedCount === totalCount && totalCount > 0;
  const progressPct = totalCount > 0 ? (revealedCount / totalCount) * 100 : 0;

  // Ordered list of revealed photos for next/prev lightbox navigation
  const revealedList = ISU_RAAT_PHOTOS.filter((p) => revealedSerials.has(p.serial));

  const stepLightbox = useCallback(
    (delta: number) => {
      if (!lightboxPhoto || revealedList.length <= 1) return;
      const idx = revealedList.findIndex((p) => p.serial === lightboxPhoto.serial);
      if (idx === -1) return;
      const nextIdx = (idx + delta + revealedList.length) % revealedList.length;
      setLightboxPhoto(revealedList[nextIdx]);
    },
    [lightboxPhoto, revealedList],
  );

  // Keyboard support inside fullscreen lightbox
  useEffect(() => {
    if (!lightboxPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
      if (e.key === 'ArrowRight') stepLightbox(1);
      if (e.key === 'ArrowLeft') stepLightbox(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPhoto, stepLightbox]);

  // First unrevealed card gets slightly stronger animated hand cue
  const firstUnrevealedSerial =
    ISU_RAAT_PHOTOS.find((p) => !revealedSerials.has(p.serial))?.serial ?? -1;

  return (
    <motion.div
      key="scratch-surprise-page"
      data-testid="scratch-surprise-page"
      data-fading-to-letter={isFadingToLetter ? 'true' : 'false'}
      data-letter-countdown={letterCountdownSec ?? ''}
      initial={{ opacity: 0, y: 16 }}
      animate={isFadingToLetter ? { opacity: 0, scale: 0.985, y: -10 } : { opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: isFadingToLetter ? 0.72 : 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-10 overflow-y-auto overflow-x-hidden overscroll-y-contain"
    >
      {/* Slim sticky navigation & live progress bar (keeps mobile sticky total well under 15%) */}
      <header className="scratch-topbar sticky top-0 z-30 w-full">
        <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-3 px-3.5 py-2 sm:px-6 sm:py-2.5">
          <button
            type="button"
            data-testid="back-to-proposal-button"
            onClick={(e) => {
              e.stopPropagation();
              onBackToProposal();
            }}
            aria-label="Back to proposal screen"
            className="scratch-back-btn flex items-center gap-1.5 rounded-full font-semibold text-[#831843] transition-transform duration-150 hover:scale-[1.03] active:scale-95 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Back to Proposal</span>
            <span className="sm:hidden">Back</span>
          </button>

          {/* Clean unboxed tabular reveal progress counter (zero static pills) */}
          <p
            data-testid="scratch-progress-label"
            aria-live="polite"
            className="scratch-progress-text font-semibold tabular-nums text-[#6b153c] whitespace-nowrap shrink-0"
          >
            {formatRevealProgress(revealedCount, totalCount)}
          </p>
        </div>

        {/* Hairline rose progress indicator along bottom edge */}
        <div aria-hidden="true" className="h-[2px] w-full bg-white/40">
          <div
            className="h-full origin-left bg-gradient-to-r from-[#ff2a85] via-[#ff64ae] to-[#ff2a85] transition-transform duration-500 ease-out"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>
      </header>

      {/* Delicate floating 3-second countdown ribbon appearing ONLY once ALL photos are revealed */}
      <AnimatePresence>
        {allRevealed && letterCountdownSec !== null && (
          <motion.div
            key="letter-countdown-banner"
            data-testid="letter-countdown-banner"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed inset-x-0 top-[56px] z-40 flex justify-center px-4 sm:top-[64px]"
          >
            <div className="scratch-countdown-banner overflow-hidden rounded-2xl px-4 py-2 text-center sm:px-5 sm:py-2.5">
              <p className="text-xs font-semibold tabular-nums text-[#6b153c] sm:text-sm">
                {formatLetterCountdownLabel(letterCountdownSec, totalCount)}
              </p>
              <div aria-hidden="true" className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-pink-200/80">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: ALL_REVEALED_DELAY_MS / 1000, ease: 'linear' }}
                  className="h-full origin-left rounded-full bg-gradient-to-r from-[#ff1e7a] via-[#ff64ae] to-[#ff1e7a]"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main gallery content with open sky margins so floating 3D teddies & hearts stay visible */}
      <main className="mx-auto w-full max-w-[1080px] px-4 pt-5 pb-24 sm:px-6 sm:pt-8 sm:pb-28 lg:pt-10">
        {/* Hero heading card — luminous translucent editorial header */}
        <section className="scratch-hero-header mx-auto text-center">
          <p className="scratch-hero-kicker font-semibold text-[#9d174d]/90">
            For My Favourite Person · {FAVOURITE_PERSON_NAME}
          </p>

          <h1
            id="scratch-gallery-heading"
            className="scratch-hero-title font-display font-bold leading-tight tracking-tight [text-wrap:balance]"
          >
            <span className="text-romantic-shimmer">
              Special Memories of {FAVOURITE_PERSON_NAME}
            </span>{' '}
            <span className="inline-block" style={{ color: '#ff2a85' }}>💗</span>
          </h1>

          <p className="scratch-hero-subtitle mx-auto max-w-xl font-medium text-[#5c1234] [text-wrap:balance]">
            Every picture holds a little surprise. Scratch to discover what&apos;s hidden underneath!
          </p>
        </section>

        {/* Responsive Serial Photo Gallery Grid (strict 1 -> 7 order preserved) */}
        <section
          aria-labelledby="scratch-gallery-heading"
          data-testid="scratch-gallery-grid"
          className="scratch-gallery-grid mx-auto"
        >
          {ISU_RAAT_PHOTOS.map((photo, index) => {
            // Keep exact serial DOM order (1..7) while centering the single trailing 7th card cleanly
            const isTrailingOdd =
              index === ISU_RAAT_PHOTOS.length - 1 && ISU_RAAT_PHOTOS.length % 3 === 1;
            const isTrailingPairOdd =
              index === ISU_RAAT_PHOTOS.length - 1 && ISU_RAAT_PHOTOS.length % 2 === 1;

            return (
              <ScratchPhotoCard
                key={photo.id}
                photo={photo}
                totalCount={totalCount}
                revealed={revealedSerials.has(photo.serial)}
                featuredHint={photo.serial === firstUnrevealedSerial}
                onReveal={onRevealMemory}
                onScratchSparkle={onScratchSparkle}
                onOpenLightbox={setLightboxPhoto}
                className={`${isTrailingOdd ? 'scratch-card-last-desktop' : ''} ${
                  isTrailingPairOdd ? 'scratch-card-last-tablet' : ''
                }`}
              />
            );
          })}
        </section>

        {/* Romantic Finale Card at the end of the gallery */}
        <section
          data-testid="scratch-finale-section"
          aria-labelledby="scratch-finale-heading"
          className="mt-10 flex justify-center sm:mt-14 lg:mt-16"
        >
          <div className="romantic-glass-card scratch-finale-card relative text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-px left-8 right-8 h-[2px] rounded-full bg-gradient-to-r from-transparent via-white to-transparent"
            />

            {/* Blooming animated corner roses */}
            <div className="celebration-rose-tl pointer-events-none absolute">
              <DecorativeRoseSvg className="celebration-rose-top-svg" />
            </div>
            <div className="celebration-rose-tr pointer-events-none absolute scale-x-[-1]">
              <DecorativeRoseSvg className="celebration-rose-top-svg" />
            </div>

            <p className="celebration-kicker font-semibold text-[#c2185b]">
              {allRevealed
                ? `All ${totalCount} Memories Revealed · Forever Yours`
                : `${revealedCount} of ${totalCount} Uncovered · ${FAVOURITE_PERSON_NAME}`}
            </p>

            {/* Cute animated 3D teddy bear holding a glowing heart */}
            <div className="celebration-teddy-wrap flex justify-center">
              <TeddyBear3D
                mood="celebrating"
                sizeClassName="scratch-finale-teddy"
                onBoop={onTeddyBoop}
              />
            </div>

            {/* Required end-of-gallery romantic quote */}
            <h2
              id="scratch-finale-heading"
              className="scratch-finale-title font-display font-bold leading-snug tracking-tight [text-wrap:balance]"
            >
              <span className="text-romantic-shimmer">
                Every picture is special, but you are my favourite memory.
              </span>{' '}
              <span className="inline-block" style={{ color: '#ff2a85' }}>💗</span>
            </h2>

            <div
              aria-hidden="true"
              className="celebration-divider mx-auto h-px bg-gradient-to-r from-transparent via-pink-400/75 to-transparent"
            />

            <p className="celebration-subtext mx-auto max-w-md font-medium text-[#6b153c] [text-wrap:balance]">
              {allRevealed
                ? `Every single smile of yours makes my world brighter, ${FAVOURITE_PERSON_NAME}. Here's to our beautiful story! 🌷`
                : 'Scratch every glowing pink card above to uncover all the memories waiting for you ✨'}
            </p>

            <div className="celebration-actions flex flex-wrap items-center justify-center">
              {allRevealed ? (
                <button
                  type="button"
                  data-testid="open-love-letter-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenLoveLetter();
                  }}
                  className="btn-yes-radiant celebration-btn-primary flex items-center rounded-full font-bold text-white whitespace-nowrap shrink-0"
                >
                  <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span>Open Love Letter 💌</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="finale-more-hearts-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoreHearts();
                  }}
                  className="btn-yes-radiant celebration-btn-primary flex items-center rounded-full font-bold text-white whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span>Send More Hearts 💗</span>
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onBackToProposal();
                }}
                className="btn-no-frosted celebration-btn-secondary flex items-center rounded-full font-semibold transition-transform duration-150 hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Proposal</span>
              </button>
            </div>
          </div>
        </section>

        {/* Subtle glowing creator credit at bottom of Scratch Surprise Page */}
        <CreatorCredit variant="inline" tone="light" />
      </main>

      {/* Clean Fullscreen Lightbox for viewing any revealed photo unobstructed */}
      <AnimatePresence>
        {lightboxPhoto && (
          <motion.div
            key="photo-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`Memory ${lightboxPhoto.serial} of ${FAVOURITE_PERSON_NAME}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              e.stopPropagation();
              setLightboxPhoto(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#32081c]/82 p-4 sm:p-8"
          >
            <motion.div
              initial={{ scale: 0.93, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[88dvh] max-w-[92vw] flex-col items-center rounded-[24px] border border-white/80 bg-[#fff5fa] p-2.5 shadow-[0_28px_80px_rgba(48,4,24,0.55)] sm:p-3.5"
            >
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Close photo viewer"
                className="absolute -top-3.5 -right-3.5 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white bg-[#ff2a85] text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>

              <img
                src={lightboxPhoto.src}
                alt={lightboxPhoto.alt}
                referrerPolicy="no-referrer"
                className="max-h-[74dvh] max-w-[84vw] rounded-[16px] object-contain"
              />

              <div className="mt-2.5 flex w-full items-center justify-between gap-4 px-2">
                <span className="text-xs font-semibold tabular-nums text-[#9d174d]">
                  Memory {lightboxPhoto.serial} / {totalCount}
                </span>
                <span className="font-display italic text-xs sm:text-sm font-semibold text-[#6b153c] truncate">
                  Another beautiful memory of you 💗
                </span>
                {revealedList.length > 1 ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => stepLightbox(-1)}
                      aria-label="Previous revealed memory"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-pink-200 bg-white text-[#9d174d] hover:bg-pink-50"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepLightbox(1)}
                      aria-label="Next revealed memory"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-pink-200 bg-white text-[#9d174d] hover:bg-pink-50"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <span className="w-8 shrink-0" aria-hidden="true" />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
