export type DeviceTier = 'desktop' | 'tablet' | 'mobile';

export interface ResponsiveCameraConfig {
  tier: DeviceTier;
  /** Vertical field of view in degrees */
  fov: number;
  /** Resting camera Z coordinate */
  cameraZ: number;
  /** Camera far clipping plane (comfortably clears sky dome radius 62) */
  cameraFar: number;
  /** Exponential fog density (relaxed on pulled-back cameras so pink stays vivid) */
  fogDensity: number;
  /** Horizontal ambient orbit scale (1.0 on desktop — untouched) */
  spreadX: number;
  /** Vertical ambient orbit scale (1.0 on desktop — untouched) */
  spreadY: number;
  /** Additional camera parallax scale (gentler on small touch screens) */
  parallaxScale: number;
}

export const SKY_DOME_RADIUS = 62;

/**
 * Exact legacy desktop camera framing — MUST remain unchanged for 1024px+ viewports.
 */
export const DESKTOP_CAMERA_CONFIG: ResponsiveCameraConfig = {
  tier: 'desktop',
  fov: 48,
  cameraZ: 18,
  cameraFar: 120,
  fogDensity: 0.02,
  spreadX: 1,
  spreadY: 1,
  parallaxScale: 1,
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function getDeviceTier(viewportWidth: number): DeviceTier {
  if (viewportWidth >= 1024) return 'desktop';
  if (viewportWidth >= 768) return 'tablet';
  return 'mobile';
}

/**
 * Computes responsive 3D camera framing & fog compensation by device tier and aspect ratio.
 *
 * - Desktop (`>= 1024px`): strictly returns the exact original framing (`fov: 48, z: 18, fog: 0.02`).
 * - Tablet (`768px–1023px`): keeps desktop framing in landscape; gently pulls back in portrait.
 * - Mobile (`<= 767px`): pulls camera back in portrait so floating 3D teddy bears, large hearts,
 *   balloons, butterflies, blossoms, and sparkles stay brightly visible around the compact card.
 */
export function getResponsiveCameraConfig(
  viewportWidth: number,
  viewportHeight: number,
): ResponsiveCameraConfig {
  const safeW = Math.max(1, viewportWidth);
  const safeH = Math.max(1, viewportHeight);
  const tier = getDeviceTier(safeW);

  if (tier === 'desktop') {
    return { ...DESKTOP_CAMERA_CONFIG };
  }

  const aspect = safeW / safeH;

  if (tier === 'tablet') {
    if (aspect >= 1.05) {
      return {
        ...DESKTOP_CAMERA_CONFIG,
        tier: 'tablet',
      };
    }
    // Smooth transition from square (1.05) down to portrait tablet (0.68)
    const t = clamp01((1.05 - aspect) / (1.05 - 0.68));
    return {
      tier: 'tablet',
      fov: Number(lerp(48, 52, t).toFixed(2)),
      cameraZ: Number(lerp(18, 23.5, t).toFixed(2)),
      cameraFar: 130,
      fogDensity: Number(lerp(0.02, 0.0155, t).toFixed(4)),
      spreadX: Number(lerp(1, 0.78, t).toFixed(3)),
      spreadY: Number(lerp(1, 1.32, t).toFixed(3)),
      parallaxScale: 0.75,
    };
  }

  // Mobile (<= 767px)
  if (aspect >= 1.05) {
    // Landscape mobile: slight pullback so compact card still has lush perimeter objects
    return {
      tier: 'mobile',
      fov: 51,
      cameraZ: 21,
      cameraFar: 130,
      fogDensity: 0.0175,
      spreadX: 0.92,
      spreadY: 0.92,
      parallaxScale: 0.5,
    };
  }

  // Portrait mobile: 0 at aspect=1.05 -> 1 at tall phone aspect<=0.46 (e.g. 390x844)
  const t = clamp01((1.05 - aspect) / (1.05 - 0.46));
  return {
    tier: 'mobile',
    fov: Number(lerp(51, 56, t).toFixed(2)),
    cameraZ: Number(lerp(21, 27.5, t).toFixed(2)),
    cameraFar: 145,
    fogDensity: Number(lerp(0.0175, 0.012, t).toFixed(4)),
    spreadX: Number(lerp(0.86, 0.48, t).toFixed(3)),
    spreadY: Number(lerp(1.08, 1.92, t).toFixed(3)),
    parallaxScale: 0.45,
  };
}
