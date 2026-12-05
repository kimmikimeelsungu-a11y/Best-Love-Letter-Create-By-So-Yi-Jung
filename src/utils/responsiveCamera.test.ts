import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DESKTOP_CAMERA_CONFIG,
  SKY_DOME_RADIUS,
  getDeviceTier,
  getResponsiveCameraConfig,
} from './responsiveCamera';

test('getDeviceTier classifies desktop (>=1024), tablet (768-1023), and mobile (<=767)', () => {
  assert.equal(getDeviceTier(1920), 'desktop');
  assert.equal(getDeviceTier(1440), 'desktop');
  assert.equal(getDeviceTier(1024), 'desktop');
  assert.equal(getDeviceTier(1023), 'tablet');
  assert.equal(getDeviceTier(768), 'tablet');
  assert.equal(getDeviceTier(767), 'mobile');
  assert.equal(getDeviceTier(390), 'mobile');
  assert.equal(getDeviceTier(320), 'mobile');
});

test('desktop (1024px+) always preserves exact legacy camera, fog, and spread values', () => {
  const desktopViewports: Array<[number, number]> = [
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [1024, 1366], // even tall 1024px window keeps desktop untouched
  ];

  for (const [w, h] of desktopViewports) {
    const cfg = getResponsiveCameraConfig(w, h);
    assert.deepEqual(cfg, DESKTOP_CAMERA_CONFIG, `Desktop ${w}x${h} config must remain untouched`);
  }
});

test('portrait mobile (390x844) pulls camera back, widens horizontal frustum, relaxes fog, and clears sky dome', () => {
  const desktop = getResponsiveCameraConfig(1440, 900);
  const mobile = getResponsiveCameraConfig(390, 844);

  assert.equal(mobile.tier, 'mobile');
  assert.ok(mobile.cameraZ > desktop.cameraZ + 6, `Expected mobile cameraZ pullback, got ${mobile.cameraZ}`);
  assert.ok(mobile.fov > desktop.fov, `Expected wider mobile FOV, got ${mobile.fov}`);
  assert.ok(mobile.fogDensity < desktop.fogDensity, `Expected softer fog on pulled-back mobile camera`);
  assert.ok(mobile.cameraZ < SKY_DOME_RADIUS - 15, 'Camera must stay comfortably inside sky dome');
  assert.ok(
    mobile.cameraFar > mobile.cameraZ + SKY_DOME_RADIUS,
    'cameraFar must exceed cameraZ + SKY_DOME_RADIUS so back of sky dome never clips',
  );

  // Check visible horizontal half-width at z=0 dramatically increases vs legacy z=18, fov=48
  const aspect = 390 / 844;
  const legacyHalfW = desktop.cameraZ * Math.tan(((desktop.fov / 2) * Math.PI) / 180) * aspect;
  const mobileHalfW = mobile.cameraZ * Math.tan(((mobile.fov / 2) * Math.PI) / 180) * aspect;
  assert.ok(
    mobileHalfW > legacyHalfW * 1.7,
    `Expected mobile visible half-width (${mobileHalfW.toFixed(2)}) > 1.7x legacy (${legacyHalfW.toFixed(2)})`,
  );

  // Verify upper/lower floating mini teddies sit in the visible open sky above/below a compact ~325px card
  const cardHalfNdcY = (325 / 2) / (844 / 2); // ~0.385
  const upperTeddy = { x: -6.2 * mobile.spreadX, y: 4.8 * mobile.spreadY, z: -4.2 };
  const distUpper = mobile.cameraZ - upperTeddy.z;
  const halfHUpper = distUpper * Math.tan(((mobile.fov / 2) * Math.PI) / 180);
  const halfWUpper = halfHUpper * aspect;
  const ndcX = upperTeddy.x / halfWUpper;
  const ndcY = upperTeddy.y / halfHUpper;
  assert.ok(Math.abs(ndcX) < 0.88, `Upper teddy should be inside horizontal bounds, got ndcX=${ndcX.toFixed(2)}`);
  assert.ok(ndcY > cardHalfNdcY + 0.08 && ndcY < 0.88, `Upper teddy should float visibly above compact card, got ndcY=${ndcY.toFixed(2)}`);
});

test('portrait tablet (768x1024) applies gentle pullback and keeps landscape tablet matching desktop', () => {
  const portrait = getResponsiveCameraConfig(768, 1024);
  const landscape = getResponsiveCameraConfig(1000, 700);

  assert.equal(portrait.tier, 'tablet');
  assert.ok(portrait.cameraZ > DESKTOP_CAMERA_CONFIG.cameraZ);
  assert.ok(portrait.cameraZ < getResponsiveCameraConfig(390, 844).cameraZ);
  assert.ok(portrait.cameraFar > portrait.cameraZ + SKY_DOME_RADIUS);

  assert.equal(landscape.tier, 'tablet');
  assert.equal(landscape.cameraZ, DESKTOP_CAMERA_CONFIG.cameraZ);
  assert.equal(landscape.fov, DESKTOP_CAMERA_CONFIG.fov);
});
