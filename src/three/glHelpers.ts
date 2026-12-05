import * as THREE from 'three';

let cachedSoftwareGl: boolean | null = null;

/**
 * Detects software WebGL renderers (SwiftShader, llvmpipe, WARP) from the GPU renderer string.
 * Cached so we only create and immediately release a probe context once.
 */
export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

/**
 * Schedules the next frame on software WebGL only AFTER GPU/CPU commands finish,
 * followed by a calm breathing interval so the main thread & UI stay responsive.
 */
export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  setTimer: (id: number) => void,
  pauseMs = 80,
): void {
  const gl = renderer.getContext();
  if ('fenceSync' in gl && typeof gl.fenceSync === 'function') {
    const gl2 = gl as WebGL2RenderingContext;
    const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl2.flush();
    const poll = () => {
      if (!sync) {
        setTimer(window.setTimeout(cb, pauseMs));
        return;
      }
      const state = gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
      if (state === gl2.UNSIGNALED) {
        setTimer(window.setTimeout(poll, 6));
      } else {
        gl2.deleteSync(sync);
        setTimer(window.setTimeout(cb, pauseMs));
      }
    };
    setTimer(window.setTimeout(poll, 6));
  } else {
    gl.finish();
    setTimer(window.setTimeout(cb, pauseMs));
  }
}

/**
 * Procedural soft plush fleece micro-relief grayscale bump texture for teddy bears.
 */
export function createPlushFurBumpTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Soft deterministic fuzzy tuft noise
  let seed = 104729;
  const rand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 2.2;
    const shade = Math.floor(85 + rand() * 110);
    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.34)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const angle = rand() * Math.PI * 2;
    const len = 3 + rand() * 5;
    const shade = Math.floor(105 + rand() * 115);
    ctx.strokeStyle = `rgba(${shade},${shade},${shade},0.22)`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural 4-point twinkling star sparkle sprite texture.
 */
export function createSparkleTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const glow = ctx.createRadialGradient(half, half, 0, half, half, half);
  glow.addColorStop(0, 'rgba(255, 255, 255, 1)');
  glow.addColorStop(0.22, 'rgba(255, 232, 244, 0.9)');
  glow.addColorStop(0.55, 'rgba(255, 140, 200, 0.25)');
  glow.addColorStop(1, 'rgba(255, 140, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Crisp 4-point diamond star glint
  ctx.save();
  ctx.translate(half, half);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  ctx.moveTo(0, -half * 0.88);
  ctx.quadraticCurveTo(4, -4, half * 0.88, 0);
  ctx.quadraticCurveTo(4, 4, 0, half * 0.88);
  ctx.quadraticCurveTo(-4, 4, -half * 0.88, 0);
  ctx.quadraticCurveTo(-4, -4, 0, -half * 0.88);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural soft radial bokeh light orb texture.
 */
export function createSoftOrbTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.38, 'rgba(255, 214, 234, 0.55)');
  grad.addColorStop(0.72, 'rgba(255, 118, 184, 0.18)');
  grad.addColorStop(1, 'rgba(255, 92, 168, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural dreamy pink romantic sky dome texture (SRGBColorSpace).
 */
export function createSkyDomeTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const vert = ctx.createLinearGradient(0, 0, 0, height);
  vert.addColorStop(0, '#ffe6f2');
  vert.addColorStop(0.28, '#ffc5e0');
  vert.addColorStop(0.55, '#ffa2cd');
  vert.addColorStop(0.8, '#ff7ab8');
  vert.addColorStop(1, '#f44c98');
  ctx.fillStyle = vert;
  ctx.fillRect(0, 0, width, height);

  // Soft glowing ambient rose & pearl aurora blooms
  const blooms = [
    { x: width * 0.25, y: height * 0.34, r: 140, c0: 'rgba(255,255,255,0.58)', c1: 'rgba(255,255,255,0)' },
    { x: width * 0.72, y: height * 0.28, r: 150, c0: 'rgba(255,244,250,0.5)', c1: 'rgba(255,244,250,0)' },
    { x: width * 0.5, y: height * 0.62, r: 165, c0: 'rgba(255,42,133,0.34)', c1: 'rgba(255,42,133,0)' },
    { x: width * 0.12, y: height * 0.72, r: 120, c0: 'rgba(255,105,180,0.3)', c1: 'rgba(255,105,180,0)' },
    { x: width * 0.88, y: height * 0.68, r: 130, c0: 'rgba(255,192,223,0.4)', c1: 'rgba(255,192,223,0)' },
  ];

  for (const b of blooms) {
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    g.addColorStop(0, b.c0);
    g.addColorStop(1, b.c1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Soft rosy contact shadow disc beneath the hero 3D teddy bear.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
  grad.addColorStop(0, 'rgba(157, 23, 77, 0.36)');
  grad.addColorStop(0.55, 'rgba(219, 39, 119, 0.14)');
  grad.addColorStop(1, 'rgba(219, 39, 119, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
