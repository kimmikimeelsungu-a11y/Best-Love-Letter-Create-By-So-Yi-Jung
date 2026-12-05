import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCRATCH_REVEAL_THRESHOLD,
  createScratchGrid,
  formatRevealProgress,
  getScratchBrushRadius,
  getScratchRatio,
  resetScratchGrid,
  shouldAutoReveal,
  stampScratchSegment,
} from './scratchMath';
import { ISU_RAAT_PHOTOS } from '../data/isuRaatPhotos';

test('ISU_RAAT_PHOTOS preserves all 7 uploaded photos in strict 1..7 serial order without duplicates', () => {
  assert.equal(ISU_RAAT_PHOTOS.length, 7);
  const seenSrc = new Set<string>();
  const expectedPrefixes = [
    '825271219_',
    '825271318_',
    '801430343_',
    '797841473_',
    '801101917_',
    '795507913_',
    '831906398_',
  ];

  ISU_RAAT_PHOTOS.forEach((photo, idx) => {
    assert.equal(photo.serial, idx + 1, `Photo at index ${idx} must have serial ${idx + 1}`);
    assert.ok(
      photo.src.startsWith(`/assets/aistudio/${expectedPrefixes[idx]}`),
      `Photo ${idx + 1} out of original upload order: ${photo.src}`,
    );
    assert.ok(photo.naturalWidth > 0 && photo.naturalHeight > 0);
    assert.equal(seenSrc.has(photo.src), false, 'Duplicate photo URL detected');
    seenSrc.add(photo.src);
  });
});

test('single tap/click dab never triggers auto-reveal (real scratching required)', () => {
  const grid = createScratchGrid(32, 40);
  const ratio = stampScratchSegment(grid, 300, 375, 150, 187, 150, 187, 28);
  assert.ok(ratio > 0 && ratio < 0.06, `Single click should clear <6%, got ${(ratio * 100).toFixed(1)}%`);
  assert.equal(shouldAutoReveal(ratio), false);
});

test('independent scratch grids never leak state between cards', () => {
  const card1 = createScratchGrid(32, 40);
  const card2 = createScratchGrid(32, 40);

  stampScratchSegment(card1, 300, 375, 20, 60, 280, 60, 30);
  stampScratchSegment(card1, 300, 375, 20, 130, 280, 130, 30);

  assert.ok(getScratchRatio(card1) > 0.25);
  assert.equal(getScratchRatio(card2), 0, 'Untouched card2 must remain 0% scratched');
});

test('sweeping across card smoothly crosses 65% threshold and auto-reveals', () => {
  const grid = createScratchGrid(32, 40);
  const w = 300;
  const h = 375;
  const brush = getScratchBrushRadius(w, false);

  let ratio = 0;
  let reachedReveal = false;
  for (let y = 25; y <= h - 20; y += brush * 1.45) {
    ratio = stampScratchSegment(grid, w, h, 20, y, w - 20, y, brush);
    if (shouldAutoReveal(ratio)) {
      reachedReveal = true;
      break;
    }
  }

  assert.equal(SCRATCH_REVEAL_THRESHOLD, 0.65);
  assert.equal(reachedReveal, true, `Expected sweeping strokes to cross 65%, ended at ${(ratio * 100).toFixed(1)}%`);
  assert.equal(shouldAutoReveal(0.649), false);
  assert.equal(shouldAutoReveal(0.65), true);

  resetScratchGrid(grid);
  assert.equal(getScratchRatio(grid), 0);
});

test('touch brush radius is comfortably larger than mouse brush radius', () => {
  const mouseR = getScratchBrushRadius(280, false);
  const touchR = getScratchBrushRadius(280, true);
  assert.ok(touchR > mouseR, `Expected touch radius (${touchR}) > mouse radius (${mouseR})`);
  assert.ok(touchR >= 24 && touchR <= 34);
});

test('formatRevealProgress displays clean clamped counter with heart', () => {
  assert.equal(formatRevealProgress(0, 7), '0 / 7 Memories Revealed 💗');
  assert.equal(formatRevealProgress(3, 7), '3 / 7 Memories Revealed 💗');
  assert.equal(formatRevealProgress(7, 7), '7 / 7 Memories Revealed 💗');
  assert.equal(formatRevealProgress(99, 7), '7 / 7 Memories Revealed 💗');
  assert.equal(formatRevealProgress(-2, 7), '0 / 7 Memories Revealed 💗');
});
