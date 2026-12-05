import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_DIRECTIONS,
  clampOffsetToViewport,
  computeEscapeBounds,
  computeNextEscape,
  getCardRectForOffset,
  type EscapeDirection,
  type ViewportBounds,
} from './runaway';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('computeEscapeBounds exposes BOTH negative (left/top) and positive (right/bottom) travel on desktop', () => {
  const bounds: ViewportBounds = {
    viewportWidth: 1440,
    viewportHeight: 900,
    cardWidth: 460,
    cardHeight: 460,
  };
  const limits = computeEscapeBounds(bounds);

  assert.ok(limits.minX < -400, `Expected minX < -400, got ${limits.minX}`);
  assert.ok(limits.maxX > 400, `Expected maxX > 400, got ${limits.maxX}`);
  assert.ok(limits.minY < -150, `Expected minY < -150, got ${limits.minY}`);
  assert.ok(limits.maxY > 100, `Expected maxY > 100, got ${limits.maxY}`);
});

test('escapes move across ALL 4 quadrants (left, right, top, bottom) and diagonals — never stuck bottom-right', () => {
  const bounds: ViewportBounds = {
    viewportWidth: 1440,
    viewportHeight: 900,
    cardWidth: 460,
    cardHeight: 450,
  };
  const rng = createSeededRng(42);
  let current = { x: 0, y: 0 };
  const recent: EscapeDirection[] = [];
  const visitedDirections = new Set<EscapeDirection>();

  let sawLeft = false;
  let sawRight = false;
  let sawTop = false;
  let sawBottom = false;
  let sawTopLeft = false;
  let sawTopRight = false;
  let sawBottomLeft = false;
  let sawBottomRight = false;

  for (let i = 0; i < 16; i++) {
    const res = computeNextEscape({
      bounds,
      current,
      attemptCount: i,
      recentDirections: recent,
      rng,
    });

    // Strict viewport containment on EVERY single jump (including rotated AABB corners from tilt)
    const rect = getCardRectForOffset({ x: res.x, y: res.y }, bounds);
    const rad = (Math.abs(res.tilt) * Math.PI) / 180;
    const extraW = (bounds.cardWidth * (Math.cos(rad) - 1) + bounds.cardHeight * Math.sin(rad)) / 2;
    const extraH = (bounds.cardHeight * (Math.cos(rad) - 1) + bounds.cardWidth * Math.sin(rad)) / 2;
    assert.ok(rect.left - extraW >= 0, `Tilted card clipped left at step ${i}: ${rect.left - extraW}`);
    assert.ok(rect.top - extraH >= 0, `Tilted card clipped top at step ${i}: ${rect.top - extraH}`);
    assert.ok(rect.right + extraW <= bounds.viewportWidth, `Tilted card clipped right at step ${i}: ${rect.right + extraW}`);
    assert.ok(rect.bottom + extraH <= bounds.viewportHeight, `Tilted card clipped bottom at step ${i}: ${rect.bottom + extraH}`);

    // Must not repeat identical direction back-to-back
    if (recent.length > 0) {
      assert.notEqual(res.direction, recent[recent.length - 1], `Repeated direction at step ${i}`);
    }

    if (res.x < -120) sawLeft = true;
    if (res.x > 120) sawRight = true;
    if (res.y < -60) sawTop = true;
    if (res.y > 40) sawBottom = true;
    if (res.x < -120 && res.y < -60) sawTopLeft = true;
    if (res.x > 120 && res.y < -60) sawTopRight = true;
    if (res.x < -120 && res.y > 40) sawBottomLeft = true;
    if (res.x > 120 && res.y > 40) sawBottomRight = true;

    visitedDirections.add(res.direction);
    recent.push(res.direction);
    current = { x: res.x, y: res.y };
  }

  assert.equal(sawLeft, true, 'Must visit left side of viewport');
  assert.equal(sawRight, true, 'Must visit right side of viewport');
  assert.equal(sawTop, true, 'Must visit top side of viewport');
  assert.equal(sawBottom, true, 'Must visit bottom side of viewport');
  assert.equal(sawTopLeft, true, 'Must visit top-left diagonal');
  assert.equal(sawTopRight, true, 'Must visit top-right diagonal');
  assert.equal(sawBottomLeft, true, 'Must visit bottom-left diagonal');
  assert.equal(sawBottomRight, true, 'Must visit bottom-right diagonal');
  assert.equal(visitedDirections.size, ALL_DIRECTIONS.length, 'Should visit all 8 escape directions over 16 tries');
});

test('escapes stay strictly inside mobile (390x844) and tablet (768x1024) viewports', () => {
  const sizes: ViewportBounds[] = [
    { viewportWidth: 390, viewportHeight: 844, cardWidth: 332, cardHeight: 420 },
    { viewportWidth: 768, viewportHeight: 1024, cardWidth: 440, cardHeight: 460 },
    { viewportWidth: 320, viewportHeight: 568, cardWidth: 304, cardHeight: 440 },
  ];

  for (const bounds of sizes) {
    const rng = createSeededRng(1337);
    let current = { x: 0, y: 0 };
    const recent: EscapeDirection[] = [];
    let movedUp = false;
    let movedDown = false;

    for (let i = 0; i < 12; i++) {
      const res = computeNextEscape({ bounds, current, attemptCount: i, recentDirections: recent, rng });
      const rect = getCardRectForOffset(res, bounds);
      assert.ok(rect.left >= 0 && rect.right <= bounds.viewportWidth, `Horizontal overflow on ${bounds.viewportWidth}x${bounds.viewportHeight}`);
      assert.ok(rect.top >= 0 && rect.bottom <= bounds.viewportHeight, `Vertical overflow on ${bounds.viewportWidth}x${bounds.viewportHeight}`);
      if (res.y < -15) movedUp = true;
      if (res.y > 15) movedDown = true;
      recent.push(res.direction);
      current = { x: res.x, y: res.y };
    }

    assert.equal(movedUp, true, `Should move upward on ${bounds.viewportWidth}x${bounds.viewportHeight}`);
    assert.equal(movedDown, true, `Should move downward on ${bounds.viewportWidth}x${bounds.viewportHeight}`);
  }
});

test('escapes dodge away from cursor pointer coordinates', () => {
  const bounds: ViewportBounds = {
    viewportWidth: 1440,
    viewportHeight: 900,
    cardWidth: 460,
    cardHeight: 450,
  };
  const rng = createSeededRng(7);
  const pointer = { x: 780, y: 590 };

  const res = computeNextEscape({
    bounds,
    current: { x: 0, y: 0 },
    attemptCount: 0,
    pointer,
    rng,
  });

  const rect = getCardRectForOffset(res, bounds);
  const newNoX = rect.left + bounds.cardWidth * 0.68;
  const newNoY = rect.top + bounds.cardHeight * 0.84;
  const dist = Math.hypot(newNoX - pointer.x, newNoY - pointer.y);
  assert.ok(dist > 180, `Expected escaped NO button > 180px from cursor, got ${dist.toFixed(1)}`);
});

test('clampOffsetToViewport pulls out-of-bounds offset safely back after window resize', () => {
  const smallViewport: ViewportBounds = {
    viewportWidth: 600,
    viewportHeight: 650,
    cardWidth: 420,
    cardHeight: 440,
  };
  const extremeOffsets = [
    { x: -900, y: -600 },
    { x: 900, y: 600 },
    { x: -500, y: 500 },
    { x: 500, y: -500 },
  ];

  for (const offset of extremeOffsets) {
    const clamped = clampOffsetToViewport(offset, smallViewport);
    const rect = getCardRectForOffset(clamped, smallViewport);
    assert.ok(rect.left >= 0);
    assert.ok(rect.top >= 0);
    assert.ok(rect.right <= smallViewport.viewportWidth);
    assert.ok(rect.bottom <= smallViewport.viewportHeight);
  }
});

test('standalone NO button escapes across all 8 directions without covering the stationary proposal card', () => {
  const btnBounds: ViewportBounds = {
    viewportWidth: 1440,
    viewportHeight: 900,
    cardWidth: 126,
    cardHeight: 46,
    padding: 36,
    topPadding: 54,
    bottomPadding: 88,
  };
  const proposalCardRect = { left: 494, top: 187, right: 946, bottom: 713 };
  const rng = createSeededRng(99);
  let current = { x: 100, y: 180 };
  const recent: EscapeDirection[] = [];
  const visited = new Set<EscapeDirection>();

  for (let i = 0; i < 16; i++) {
    const res = computeNextEscape({
      bounds: btnBounds,
      current,
      attemptCount: i,
      recentDirections: recent,
      avoidRect: proposalCardRect,
      rng,
    });
    const rect = getCardRectForOffset(res, btnBounds);
    assert.ok(rect.left >= 0 && rect.right <= 1440);
    assert.ok(rect.top >= 0 && rect.bottom <= 900);
    const overlapsCard = !(
      rect.right < proposalCardRect.left ||
      rect.left > proposalCardRect.right ||
      rect.bottom < proposalCardRect.top ||
      rect.top > proposalCardRect.bottom
    );
    assert.equal(overlapsCard, false, `NO button overlapped proposal card at step ${i} (${res.direction})`);
    visited.add(res.direction);
    recent.push(res.direction);
    current = { x: res.x, y: res.y };
  }

  assert.equal(visited.size, ALL_DIRECTIONS.length, 'Standalone NO button should visit all 8 directions');
});

test('compact mobile standalone NO button escapes strictly inside 390x844 avoiding YES button and dock', () => {
  const btnBounds: ViewportBounds = {
    viewportWidth: 390,
    viewportHeight: 844,
    cardWidth: 96,
    cardHeight: 44,
    padding: 14,
    topPadding: 44,
    bottomPadding: 74,
  };
  // Compact mobile YES button positioned near lower-left of centered ~328x325 card
  const yesButtonRect = { left: 84, top: 520, right: 194, bottom: 564 };
  const rng = createSeededRng(2026);
  let current = { x: 56, y: 120 };
  const recent: EscapeDirection[] = [];
  let visitedAboveCard = false;
  let visitedBelowCard = false;

  for (let i = 0; i < 16; i++) {
    const res = computeNextEscape({
      bounds: btnBounds,
      current,
      attemptCount: i,
      recentDirections: recent,
      avoidRect: yesButtonRect,
      rng,
    });
    const rect = getCardRectForOffset(res, btnBounds);
    assert.ok(rect.left >= 0 && rect.right <= 390, `Mobile NO button overflowed X at step ${i}`);
    assert.ok(rect.top >= 40 && rect.bottom <= 844 - 70, `Mobile NO button collided with edge/dock at step ${i}`);
    const overlapsYes = !(
      rect.right < yesButtonRect.left ||
      rect.left > yesButtonRect.right ||
      rect.bottom < yesButtonRect.top ||
      rect.top > yesButtonRect.bottom
    );
    assert.equal(overlapsYes, false, `Mobile NO button overlapped YES button at step ${i} (${res.direction})`);
    if (rect.bottom < 260) visitedAboveCard = true;
    if (rect.top > 585) visitedBelowCard = true;
    recent.push(res.direction);
    current = { x: res.x, y: res.y };
  }

  assert.equal(visitedAboveCard, true, 'Mobile NO button should visit open sky above compact card');
  assert.equal(visitedBelowCard, true, 'Mobile NO button should visit open sky below compact card');
});
