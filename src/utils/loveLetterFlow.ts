import { ALL_REVEALED_DELAY_MS } from '../data/loveLetterContent';

/**
 * Returns true ONLY when every single uploaded photo has been revealed.
 * Never returns true when totalCount <= 0 or when even one photo remains hidden.
 */
export function areAllMemoriesRevealed(revealedCount: number, totalCount: number): boolean {
  if (!Number.isFinite(revealedCount) || !Number.isFinite(totalCount)) return false;
  if (totalCount <= 0) return false;
  return Math.floor(revealedCount) >= Math.floor(totalCount);
}

/**
 * Determines whether the exact 3-second automatic transition countdown
 * from the Scratch Surprise Page to the Love Letter Page should begin.
 */
export function shouldStartLetterCountdown(params: {
  isOnScratchGallery: boolean;
  revealedCount: number;
  totalCount: number;
  alreadyAutoTransitioned: boolean;
}): boolean {
  const { isOnScratchGallery, revealedCount, totalCount, alreadyAutoTransitioned } = params;
  if (!isOnScratchGallery || alreadyAutoTransitioned) return false;
  return areAllMemoriesRevealed(revealedCount, totalCount);
}

/**
 * Computes the remaining whole countdown seconds (e.g. 3 -> 2 -> 1 -> 0)
 * from elapsed milliseconds inside the 3-second post-reveal window.
 */
export function getRemainingCountdownSeconds(
  elapsedMs: number,
  totalMs: number = ALL_REVEALED_DELAY_MS,
): number {
  const safeTotal = Math.max(0, totalMs);
  const remaining = Math.max(0, safeTotal - Math.max(0, elapsedMs));
  return Math.ceil(remaining / 1000);
}

/**
 * Formats the subtle unboxed countdown message shown during the 3-second magic beat.
 */
export function formatLetterCountdownLabel(remainingSec: number, totalCount: number): string {
  const clamped = Math.max(1, Math.min(3, Math.round(remainingSec)));
  return `All ${totalCount} memories revealed 💗 Opening your love letter in ${clamped}s...`;
}
