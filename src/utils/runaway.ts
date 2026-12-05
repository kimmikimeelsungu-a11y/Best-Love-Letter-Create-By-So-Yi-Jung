/**
 * Pure viewport-aware runaway escape math for the entire proposal interface.
 * Guarantees movement in ALL 8 directions (left, right, top, bottom, and all 4 diagonals)
 * while strictly keeping the entire card visible inside the viewport.
 */

export type EscapeDirection =
  | 'top-left'
  | 'top'
  | 'top-right'
  | 'left'
  | 'right'
  | 'bottom-left'
  | 'bottom'
  | 'bottom-right';

export type TeddyMood = 'idle' | 'hoverYes' | 'surprised' | 'shy' | 'giggle' | 'zoom' | 'boop' | 'celebrating';

export interface ViewportBounds {
  viewportWidth: number;
  viewportHeight: number;
  cardWidth: number;
  cardHeight: number;
  padding?: number;
  topPadding?: number;
  bottomPadding?: number;
}

export interface EscapeBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  centerLeft: number;
  centerTop: number;
  spanX: number;
  spanY: number;
}

export interface EscapeOffset {
  x: number;
  y: number;
}

export interface PointerPosition {
  x: number;
  y: number;
}

export interface AvoidRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface EscapeRequest {
  bounds: ViewportBounds;
  current: EscapeOffset;
  attemptCount: number;
  recentDirections?: EscapeDirection[];
  pointer?: PointerPosition | null;
  avoidRect?: AvoidRect | null;
  rng?: () => number;
}

export interface EscapeResult {
  x: number;
  y: number;
  direction: EscapeDirection;
  tilt: number;
  worldShiftX: number;
  worldShiftY: number;
  reaction: string;
  teddyMood: Extract<TeddyMood, 'surprised' | 'shy' | 'giggle' | 'zoom'>;
}

export const ALL_DIRECTIONS: readonly EscapeDirection[] = [
  'top-left',
  'top',
  'top-right',
  'left',
  'right',
  'bottom-left',
  'bottom',
  'bottom-right',
] as const;

const DIRECTION_VECTORS: Record<EscapeDirection, { vx: number; vy: number }> = {
  'top-left': { vx: -1, vy: -1 },
  top: { vx: 0, vy: -1 },
  'top-right': { vx: 1, vy: -1 },
  left: { vx: -1, vy: 0 },
  right: { vx: 1, vy: 0 },
  'bottom-left': { vx: -1, vy: 1 },
  bottom: { vx: 0, vy: 1 },
  'bottom-right': { vx: 1, vy: 1 },
};

export const PLAYFUL_REACTIONS: readonly string[] = [
  'Nice try! Catch me first 😜',
  'Whoa! Wrong button alert! 🙈',
  'My paws only allow YES 💗',
  'Zooming away! Try the shiny pink button ✨',
  'Too slow! The whole world wants a YES 💕',
  'Eek! That button is strictly decorative 🌸',
  'Flying north, south, east & west! 🦋',
  'Wait—why are you chasing NO? 🥺💗',
  'Plot twist: NO moved to another galaxy ✨',
  'You know your heart wants to tap YES 💍',
];

const ESCAPE_MOODS: readonly Extract<TeddyMood, 'surprised' | 'shy' | 'giggle' | 'zoom'>[] = [
  'surprised',
  'zoom',
  'giggle',
  'shy',
];

/**
 * Computes exact symmetric translate3d(x, y) limits relative to a flexbox-centered card.
 * minX and minY are <= 0 (left/up); maxX and maxY are >= 0 (right/down).
 */
export function computeEscapeBounds(input: ViewportBounds): EscapeBounds {
  const vw = Math.max(1, input.viewportWidth);
  const vh = Math.max(1, input.viewportHeight);
  const cw = Math.max(1, Math.min(input.cardWidth, vw));
  const ch = Math.max(1, Math.min(input.cardHeight, vh));

  const desiredPad = input.padding ?? (vw < 640 ? 16 : 46);
  const desiredTop = input.topPadding ?? (vw < 640 ? 18 : 36);
  const desiredBottom = input.bottomPadding ?? (vw < 640 ? 78 : 92);

  const availX = Math.max(0, vw - cw);
  const padX = Math.min(desiredPad, availX / 2);

  const availY = Math.max(0, vh - ch);
  const totalDesiredY = desiredTop + desiredBottom;
  let padTop = desiredTop;
  let padBottom = desiredBottom;
  if (totalDesiredY > availY && totalDesiredY > 0) {
    const ratio = availY / totalDesiredY;
    padTop = Math.floor(desiredTop * ratio);
    padBottom = Math.floor(desiredBottom * ratio);
  } else if (availY < 180 && desiredBottom > availY * 0.36) {
    // Keep both upward and downward travel available on very short viewports
    padBottom = Math.max(8, Math.floor(availY * 0.36));
    padTop = Math.min(desiredTop, Math.max(6, Math.floor(availY * 0.14)));
  }

  const centerLeft = (vw - cw) / 2;
  const centerTop = (vh - ch) / 2;

  const minLeft = padX;
  const maxLeft = Math.max(minLeft, vw - cw - padX);
  const minTop = padTop;
  const maxTop = Math.max(minTop, vh - ch - padBottom);

  const minX = Math.round(minLeft - centerLeft);
  const maxX = Math.round(maxLeft - centerLeft);
  const minY = Math.round(minTop - centerTop);
  const maxY = Math.round(maxTop - centerTop);

  return {
    minX,
    maxX,
    minY,
    maxY,
    centerLeft,
    centerTop,
    spanX: Math.max(0, maxX - minX),
    spanY: Math.max(0, maxY - minY),
  };
}

/**
 * Clamps any offset strictly inside the safe visible viewport rectangle.
 */
export function clampOffsetToViewport(offset: EscapeOffset, bounds: ViewportBounds): EscapeOffset {
  const limits = computeEscapeBounds(bounds);
  return {
    x: Math.round(Math.max(limits.minX, Math.min(limits.maxX, offset.x))),
    y: Math.round(Math.max(limits.minY, Math.min(limits.maxY, offset.y))),
  };
}

/**
 * Classifies a movement delta (or target offset) into one of the 8 compass directions.
 */
export function classifyDirection(dx: number, dy: number): EscapeDirection {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (absX < 1 && absY < 1) return 'top-left';
  const angle = Math.atan2(dy, dx); // -PI..PI, 0 = right, -PI/2 = top
  const octant = Math.round((8 * angle) / (2 * Math.PI) + 8) % 8;
  const map: EscapeDirection[] = [
    'right',
    'bottom-right',
    'bottom',
    'bottom-left',
    'left',
    'top-left',
    'top',
    'top-right',
  ];
  return map[octant];
}

function sampleRange(min: number, max: number, rng: () => number): number {
  if (max <= min) return min;
  return min + rng() * (max - min);
}

/**
 * Samples a target (x, y) inside the requested directional sector of the safe viewport bounds.
 */
function samplePointInDirection(
  direction: EscapeDirection,
  limits: EscapeBounds,
  rng: () => number,
): EscapeOffset {
  const { minX, maxX, minY, maxY } = limits;
  const { vx, vy } = DIRECTION_VECTORS[direction];

  let x: number;
  if (vx < 0) {
    // Strongly in the LEFT half
    x = sampleRange(minX, minX * 0.48, rng);
  } else if (vx > 0) {
    // Strongly in the RIGHT half
    x = sampleRange(maxX * 0.48, maxX, rng);
  } else {
    // Near horizontal center band (can still be slightly left or right)
    x = sampleRange(minX * 0.28, maxX * 0.28, rng);
  }

  let y: number;
  if (vy < 0) {
    // Strongly in the TOP half
    y = sampleRange(minY, minY * 0.46, rng);
  } else if (vy > 0) {
    // Strongly in the BOTTOM half
    y = sampleRange(maxY * 0.46, maxY, rng);
  } else {
    // Near vertical middle band
    y = sampleRange(minY * 0.28, maxY * 0.28, rng);
  }

  return {
    x: Math.round(Math.max(minX, Math.min(maxX, x))),
    y: Math.round(Math.max(minY, Math.min(maxY, y))),
  };
}

/**
 * Checks whether a viewport pointer coordinate falls inside the escaped card's lower action zone
 * (where the NO button lives), adding an extra avoidance buffer.
 */
function distanceFromPointerToNoZone(
  offset: EscapeOffset,
  bounds: ViewportBounds,
  limits: EscapeBounds,
  pointer: PointerPosition,
): number {
  const cardLeft = limits.centerLeft + offset.x;
  const cardTop = limits.centerTop + offset.y;
  const isButtonSized = bounds.cardWidth <= 240 && bounds.cardHeight <= 100;
  const noX = cardLeft + bounds.cardWidth * (isButtonSized ? 0.5 : 0.68);
  const noY = cardTop + bounds.cardHeight * (isButtonSized ? 0.5 : 0.84);
  return Math.hypot(noX - pointer.x, noY - pointer.y);
}

function overlapsAvoidRect(
  offset: EscapeOffset,
  bounds: ViewportBounds,
  limits: EscapeBounds,
  avoid: AvoidRect,
  margin = 18,
): boolean {
  const left = limits.centerLeft + offset.x;
  const top = limits.centerTop + offset.y;
  const right = left + bounds.cardWidth;
  const bottom = top + bounds.cardHeight;
  return !(
    right + margin < avoid.left ||
    left - margin > avoid.right ||
    bottom + margin < avoid.top ||
    top - margin > avoid.bottom
  );
}

/**
 * Computes the next playful whole-website escape destination.
 * Actively cycles across ALL 8 directions (left, right, top, bottom, and all 4 diagonals),
 * avoids repeating recent directions, jumps a dramatic distance, and dodges away from the pointer.
 */
export function computeNextEscape(req: EscapeRequest): EscapeResult {
  const rng = req.rng ?? Math.random;
  const limits = computeEscapeBounds(req.bounds);
  const recent = req.recentDirections ?? [];
  const lastDir = recent[recent.length - 1];

  // Bag-style cycle over all 8 compass directions so every cardinal & diagonal is visited
  const recentWindow = recent.slice(-(ALL_DIRECTIONS.length - 1));
  let unvisited = ALL_DIRECTIONS.filter((d) => !recentWindow.includes(d));
  if (unvisited.length === 0) {
    unvisited = ALL_DIRECTIONS.filter((d) => d !== lastDir);
  }

  // On narrow mobile screens where horizontal span is small, ensure top/bottom directions always get fair jumps
  const canMoveX = limits.spanX >= 28;
  const canMoveY = limits.spanY >= 28;
  const viablePool = unvisited.filter((d) => {
    const v = DIRECTION_VECTORS[d];
    if (!canMoveX && v.vy === 0 && canMoveY) return false;
    if (!canMoveY && v.vx === 0 && canMoveX) return false;
    return true;
  });
  const pool = viablePool.length > 0 ? viablePool : unvisited;

  // Score candidate points from each direction in the pool
  const maxPossibleDiag = Math.hypot(limits.spanX, limits.spanY);
  const minDesiredJump = maxPossibleDiag * 0.34;

  let bestCandidate: { dir: EscapeDirection; pt: EscapeOffset; score: number } | null = null;

  const samplesPerDir = req.avoidRect ? 8 : 2;

  for (const dir of pool) {
    for (let s = 0; s < samplesPerDir; s++) {
      // On the last two samples when avoiding a rect, also try near the outer rim of the sector
      let pt = samplePointInDirection(dir, limits, rng);
      if (req.avoidRect && s >= samplesPerDir - 2) {
        const { vx, vy } = DIRECTION_VECTORS[dir];
        pt = {
          x:
            vx < 0
              ? limits.minX
              : vx > 0
                ? limits.maxX
                : Math.round(sampleRange(limits.minX * 0.45, limits.maxX * 0.45, rng)),
          y:
            vy < 0
              ? limits.minY
              : vy > 0
                ? limits.maxY
                : Math.round(sampleRange(limits.minY * 0.45, limits.maxY * 0.45, rng)),
        };
      }
      const jumpDist = Math.hypot(pt.x - req.current.x, pt.y - req.current.y);

      let score = jumpDist / Math.max(1, maxPossibleDiag);

      // Strongly encourage flipping across X and Y axes so button traverses whole viewport
      if (req.current.x > 10 && pt.x < -10) score += 0.35;
      if (req.current.x < -10 && pt.x > 10) score += 0.35;
      if (req.current.y > 10 && pt.y < -10) score += 0.35;
      if (req.current.y < -10 && pt.y > 10) score += 0.35;

      // Penalize short jumps when space is available
      if (maxPossibleDiag > 60 && jumpDist < minDesiredJump) {
        score -= 0.7;
      }

      // Bonus for staying far away from pointer
      if (req.pointer) {
        const ptrDist = distanceFromPointerToNoZone(pt, req.bounds, limits, req.pointer);
        score += Math.min(1.0, ptrDist / Math.max(200, maxPossibleDiag * 0.6)) * 0.55;
        if (ptrDist < 120) {
          score -= 1.2;
        }
      }

      // Strongly avoid covering the protected rect (proposal card / YES button)
      if (req.avoidRect && overlapsAvoidRect(pt, req.bounds, limits, req.avoidRect, 14)) {
        score -= 10.0;
      }

      // Organic jitter so every run feels genuinely unpredictable across all 8 zones
      score += rng() * 0.58;

      if (!bestCandidate || score > bestCandidate.score) {
        bestCandidate = { dir, pt, score };
      }
    }
  }

  const chosen = bestCandidate ?? {
    dir: 'top-left' as EscapeDirection,
    pt: { x: limits.minX, y: limits.minY },
  };

  // Clamp defensively so card NEVER escapes viewport
  const clamped = clampOffsetToViewport(chosen.pt, req.bounds);

  // Subtle playful tilt angle based on horizontal velocity direction
  const moveDx = clamped.x - req.current.x;
  const moveDy = clamped.y - req.current.y;
  const tiltBase = moveDx === 0 ? (req.attemptCount % 2 === 0 ? -3.2 : 3.2) : Math.sign(moveDx) * (2.6 + rng() * 2.6);
  const tilt = Number(Math.max(-5.2, Math.min(5.2, tiltBase)).toFixed(2));

  // Full-website background parallax swoosh in opposite/harmonic direction
  const normX = limits.spanX > 0 ? clamped.x / (limits.spanX / 2) : 0;
  const normY = limits.spanY > 0 ? clamped.y / (limits.spanY / 2) : 0;
  const worldShiftX = Math.round(normX * 26);
  const worldShiftY = Math.round(normY * 18);

  const reactionIndex = (req.attemptCount + Math.floor(rng() * 2)) % PLAYFUL_REACTIONS.length;
  const reaction = PLAYFUL_REACTIONS[reactionIndex];
  const teddyMood = ESCAPE_MOODS[req.attemptCount % ESCAPE_MOODS.length];

  // Report true visual sector direction for telemetry/attributes
  const reportedDirection =
    chosen.dir ?? classifyDirection(moveDx, moveDy);

  return {
    x: clamped.x,
    y: clamped.y,
    direction: reportedDirection,
    tilt,
    worldShiftX,
    worldShiftY,
    reaction,
    teddyMood,
  };
}

/**
 * Verifies that the escaped card rectangle is 100% contained within [0, vw] x [0, vh].
 */
export function getCardRectForOffset(
  offset: EscapeOffset,
  bounds: ViewportBounds,
): { left: number; top: number; right: number; bottom: number } {
  const centerLeft = (bounds.viewportWidth - bounds.cardWidth) / 2;
  const centerTop = (bounds.viewportHeight - bounds.cardHeight) / 2;
  const left = centerLeft + offset.x;
  const top = centerTop + offset.y;
  return {
    left,
    top,
    right: left + bounds.cardWidth,
    bottom: top + bounds.cardHeight,
  };
}
