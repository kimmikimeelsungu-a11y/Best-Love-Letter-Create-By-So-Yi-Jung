/** Automatically finish revealing a scratch card once ~65% is cleared */
export const SCRATCH_REVEAL_THRESHOLD = 0.65;

export interface ScratchGrid {
  readonly cols: number;
  readonly rows: number;
  readonly cells: Uint8Array;
  clearedCount: number;
}

/**
 * Allocates an independent lightweight coverage grid per scratch card so we never
 * stall mobile browsers or software renderers with repeated full-canvas getImageData().
 */
export function createScratchGrid(cols = 32, rows = 40): ScratchGrid {
  const safeCols = Math.max(4, Math.floor(cols));
  const safeRows = Math.max(4, Math.floor(rows));
  return {
    cols: safeCols,
    rows: safeRows,
    cells: new Uint8Array(safeCols * safeRows),
    clearedCount: 0,
  };
}

/**
 * Marks all grid cells touched by a circular brush of pixel radius `brushRadius`
 * along the segment (x0, y0) -> (x1, y1) inside a card surface of `width x height`.
 * Returns the updated cleared fraction in [0, 1].
 */
export function stampScratchSegment(
  grid: ScratchGrid,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  brushRadius: number,
): number {
  if (width <= 0 || height <= 0 || brushRadius <= 0) {
    return getScratchRatio(grid);
  }

  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const stepDist = Math.max(2, brushRadius * 0.42);
  const steps = Math.max(1, Math.ceil(dist / stepDist));

  const cellW = width / grid.cols;
  const cellH = height / grid.rows;
  const rSq = brushRadius * brushRadius;

  for (let s = 0; s <= steps; s++) {
    const t = dist === 0 ? 0 : s / steps;
    const px = x0 + dx * t;
    const py = y0 + dy * t;

    const minCol = Math.max(0, Math.floor((px - brushRadius) / cellW));
    const maxCol = Math.min(grid.cols - 1, Math.floor((px + brushRadius) / cellW));
    const minRow = Math.max(0, Math.floor((py - brushRadius) / cellH));
    const maxRow = Math.min(grid.rows - 1, Math.floor((py + brushRadius) / cellH));

    for (let r = minRow; r <= maxRow; r++) {
      const cy = (r + 0.5) * cellH;
      const dcy = cy - py;
      const dcySq = dcy * dcy;
      const rowOffset = r * grid.cols;

      for (let c = minCol; c <= maxCol; c++) {
        const idx = rowOffset + c;
        if (grid.cells[idx] === 1) continue;
        const cx = (c + 0.5) * cellW;
        const dcx = cx - px;
        if (dcx * dcx + dcySq <= rSq) {
          grid.cells[idx] = 1;
          grid.clearedCount += 1;
        }
      }
    }
  }

  return getScratchRatio(grid);
}

export function getScratchRatio(grid: ScratchGrid): number {
  const total = grid.cells.length;
  if (total === 0) return 0;
  return grid.clearedCount / total;
}

export function shouldAutoReveal(ratio: number, threshold = SCRATCH_REVEAL_THRESHOLD): boolean {
  return ratio >= threshold;
}

export function resetScratchGrid(grid: ScratchGrid): void {
  grid.cells.fill(0);
  grid.clearedCount = 0;
}

/**
 * Formats the live memory reveal counter shown in the Scratch Photo Surprise header.
 */
export function formatRevealProgress(revealedCount: number, totalCount: number): string {
  const safeTotal = Math.max(0, Math.floor(totalCount));
  const safeRevealed = Math.max(0, Math.min(safeTotal, Math.floor(revealedCount)));
  return `${safeRevealed} / ${safeTotal} Memories Revealed 💗`;
}

/**
 * Calculates responsive brush radius proportional to card size so scratching feels
 * natural and comfortable with both a desktop mouse and a mobile finger.
 */
export function getScratchBrushRadius(cardWidth: number, isTouch: boolean): number {
  const base = Math.max(18, Math.min(34, cardWidth * (isTouch ? 0.115 : 0.095)));
  return Math.round(base);
}
