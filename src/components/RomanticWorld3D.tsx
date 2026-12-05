import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createSkyDomeTexture,
  createSoftOrbTexture,
  createSparkleTexture,
  detectSoftwareWebGL,
  scheduleAfterDraw,
} from '../three/glHelpers';
import {
  createBalloonGeometry,
  createBalloonStringGeometry,
  createBloomingRoseGroup,
  createBlossomGroup,
  createButterflyRig,
  createButterflyWingGeometry,
  createHeartGeometry,
  createMiniFloatingTeddyGroup,
  createRosePetalGeometry,
  type ButterflyRig,
} from '../three/geometries';
import { getResponsiveCameraConfig } from '../utils/responsiveCamera';

interface RomanticWorld3DProps {
  celebrating: boolean;
  speedBoostToken: number;
  burstToken: number;
  worldShift: { x: number; y: number };
}

// Reusable scratch math objects (zero allocations inside render loop)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

interface FloatingHeartData {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  vRotX: number;
  vRotY: number;
  scale: number;
  phase: number;
}

interface PetalData {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  vRot: number;
  scale: number;
  phase: number;
}

interface ExplosionHeartData {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  scale: number;
  life: number;
  maxLife: number;
}

export function RomanticWorld3D({
  celebrating,
  speedBoostToken,
  burstToken,
  worldShift,
}: RomanticWorld3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Store reactive React props in refs so WebGLRenderer mounts strictly ONCE
  const stateRef = useRef({
    celebrating,
    speedMultiplier: 1,
    targetShiftX: 0,
    targetShiftY: 0,
    pointerX: 0,
    pointerY: 0,
    pendingBurst: false,
    reducedMotion: false,
  });

  useEffect(() => {
    stateRef.current.celebrating = celebrating;
    if (celebrating) {
      stateRef.current.pendingBurst = true;
      stateRef.current.speedMultiplier = Math.max(stateRef.current.speedMultiplier, 2.2);
    }
  }, [celebrating]);

  useEffect(() => {
    if (speedBoostToken > 0) {
      // Dramatic temporary acceleration across all 3D hearts, teddies, balloons, petals & butterflies
      stateRef.current.speedMultiplier = 4.6;
    }
  }, [speedBoostToken]);

  useEffect(() => {
    if (burstToken > 0) {
      stateRef.current.pendingBurst = true;
    }
  }, [burstToken]);

  useEffect(() => {
    stateRef.current.targetShiftX = worldShift.x;
    stateRef.current.targetShiftY = worldShift.y;
  }, [worldShift.x, worldShift.y]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    stateRef.current.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
        preserveDrawingBuffer: isSoftwareGl,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = false; // Background floating dreamworld stays silky smooth

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    // Handle WebGL context loss gracefully
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    // Track pointer smoothly for camera parallax
    const onPointerMove = (e: PointerEvent) => {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      stateRef.current.pointerX = (e.clientX / vw - 0.5) * 2;
      stateRef.current.pointerY = (e.clientY / vh - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Scene, Camera & Horizon-Matched Fog (Desktop >=1024px stays exact fov=48, z=18, fog=0.02)
    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;
    let camCfg = getResponsiveCameraConfig(initW, initH);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#ff9ec9');
    const fog = new THREE.FogExp2('#ffa5ce', camCfg.fogDensity);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(
      camCfg.fov,
      initW / initH,
      0.5,
      camCfg.cameraFar,
    );
    camera.position.set(0, 0.2, camCfg.cameraZ);

    // Studio environment reflections (PMREM RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Warm/Cool balanced romantic lighting rig
    const hemiLight = new THREE.HemisphereLight(0xffeef6, 0xe11d74, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e8, 1.55);
    keyLight.position.set(10, 14, 14);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff1476, 1.25);
    rimLight.position.set(-12, 8, -10);
    scene.add(rimLight);

    const softGlowLight1 = new THREE.PointLight(0xff4c9b, 14, 36, 1.6);
    softGlowLight1.position.set(-8, 5, 8);
    scene.add(softGlowLight1);

    const softGlowLight2 = new THREE.PointLight(0xffd6e8, 12, 36, 1.6);
    softGlowLight2.position.set(8, -4, 9);
    scene.add(softGlowLight2);

    // Track disposable resources
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // 1. Dreamy Pink Romantic Sky Dome
    const skyTex = createSkyDomeTexture();
    textures.push(skyTex);
    const skyGeo = new THREE.SphereGeometry(62, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
    geometries.push(skyGeo);
    materials.push(skyMat);
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // Deterministic pseudo-random helper for balanced composition on first paint
    let seed = 20260214;
    const rand = () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const randRange = (min: number, max: number) => min + rand() * (max - min);

    // Shared geometries
    const heartGeo = createHeartGeometry(0.62, 14, 3);
    const heroHeartGeo = createHeartGeometry(0.95, 18, 4);
    const balloonGeo = createBalloonGeometry(0.92);
    const balloonStrGeo = createBalloonStringGeometry(1.7);
    const petalGeo = createRosePetalGeometry();
    const wingGeo = createButterflyWingGeometry();
    const miniSphereGeo = new THREE.SphereGeometry(1, 12, 10);
    geometries.push(heartGeo, heroHeartGeo, balloonGeo, balloonStrGeo, petalGeo, wingGeo, miniSphereGeo);

    // Pink palette colors
    const pinkShades = [
      '#ff1e7a',
      '#ff4c9b',
      '#ff7eb9',
      '#ff9ecc',
      '#ffc2de',
      '#fff0f6',
      '#f43f8e',
      '#ff61a6',
    ];

    // 2. Instanced Floating & Rotating 3D Pink Hearts (46 across depth layers)
    const heartCount = 46;
    const instHeartMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.12,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    materials.push(instHeartMat);

    const heartInst = new THREE.InstancedMesh(heartGeo, instHeartMat, heartCount);
    heartInst.frustumCulled = false;
    const heartData: FloatingHeartData[] = [];

    for (let i = 0; i < heartCount; i++) {
      // Spread nicely around the perimeter and depth field so center shines cleanly
      const x = randRange(-17, 17);
      const y = randRange(-10, 10);
      const z = randRange(-14, 6);
      heartData.push({
        x,
        y,
        z,
        vx: randRange(-0.22, 0.22),
        vy: randRange(0.28, 0.72),
        rotX: randRange(-0.4, 0.4),
        rotY: randRange(0, Math.PI * 2),
        rotZ: randRange(-0.3, 0.3),
        vRotX: randRange(-0.35, 0.35),
        vRotY: randRange(0.55, 1.35) * (i % 2 === 0 ? 1 : -1),
        scale: randRange(0.38, 1.02),
        phase: randRange(0, Math.PI * 2),
      });
      _color.set(pinkShades[i % pinkShades.length]);
      heartInst.setColorAt(i, _color);
    }
    if (heartInst.instanceColor) heartInst.instanceColor.needsUpdate = true;
    scene.add(heartInst);

    // 3. Large Hero Rotating Glossy 3D Hearts framing left, right, top corners
    const heroHeartConfigs = [
      { x: -9.8, y: 3.4, z: 2.2, color: '#ff1f7a', scale: 1.35, speed: 0.75 },
      { x: 10.2, y: 2.9, z: 1.8, color: '#ff52a1', scale: 1.25, speed: -0.68 },
      { x: -8.6, y: -3.7, z: 2.8, color: '#ff8cc3', scale: 1.05, speed: 0.85 },
      { x: 8.9, y: -3.5, z: 2.4, color: '#ff2b85', scale: 1.18, speed: -0.8 },
      { x: -4.8, y: 5.5, z: -2.0, color: '#fff0f7', scale: 0.92, speed: 0.62 },
      { x: 5.4, y: 5.2, z: -2.5, color: '#ff69b4', scale: 0.96, speed: -0.7 },
      { x: 0.2, y: -5.8, z: -1.5, color: '#ff3b93', scale: 0.88, speed: 0.58 },
      { x: -13.2, y: 0.2, z: -3.5, color: '#ffb3d6', scale: 1.45, speed: 0.48 },
      { x: 13.4, y: -0.4, z: -3.2, color: '#ff4296', scale: 1.42, speed: -0.52 },
    ];
    const heroHearts: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; speed: number; phase: number }> = [];
    heroHeartConfigs.forEach((cfg, idx) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(cfg.color),
        emissive: new THREE.Color(cfg.color),
        emissiveIntensity: 0.22,
        roughness: 0.1,
        metalness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      });
      materials.push(mat);
      const mesh = new THREE.Mesh(heroHeartGeo, mat);
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      mesh.scale.setScalar(cfg.scale);
      scene.add(mesh);
      heroHearts.push({ mesh, baseX: cfg.x, baseY: cfg.y, speed: cfg.speed, phase: idx * 1.1 });
    });

    // 4. Floating Composite 3D Mini Teddy Bears (6 gentle plush companions in the sky)
    const miniCreamMat = new THREE.MeshStandardMaterial({ color: '#fff5fa', roughness: 0.85 });
    const miniEyeMat = new THREE.MeshStandardMaterial({ color: '#240b18', roughness: 0.12 });
    const miniHeartMat = new THREE.MeshPhysicalMaterial({
      color: '#ff1e7a',
      emissive: '#ff1e7a',
      emissiveIntensity: 0.35,
      roughness: 0.14,
      clearcoat: 0.9,
    });
    materials.push(miniCreamMat, miniEyeMat, miniHeartMat);

    const teddySpecs = [
      { x: -7.5, y: 0.4, z: 3.1, color: '#e592b8', scale: 0.9 },
      { x: 7.7, y: 0.7, z: 2.7, color: '#f2adc9', scale: 0.86 },
      { x: -11.4, y: -3.2, z: -1.5, color: '#dd7da9', scale: 0.96 },
      { x: 11.2, y: 4.5, z: -2.0, color: '#f0a2c5', scale: 0.92 },
      { x: -6.2, y: 4.8, z: -4.2, color: '#d989b2', scale: 0.8 },
      { x: 6.4, y: -4.9, z: -2.8, color: '#e592b8', scale: 0.84 },
    ];
    const floatingTeddies: Array<{ group: THREE.Group; baseX: number; baseY: number; phase: number; rotSpeed: number }> = [];
    teddySpecs.forEach((spec, idx) => {
      const furMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.88, metalness: 0.0 });
      materials.push(furMat);
      const group = createMiniFloatingTeddyGroup(
        furMat,
        miniCreamMat,
        miniEyeMat,
        heartGeo,
        miniHeartMat,
        { sphere: miniSphereGeo },
      );
      group.position.set(spec.x, spec.y, spec.z);
      group.scale.setScalar(spec.scale);
      scene.add(group);
      floatingTeddies.push({
        group,
        baseX: spec.x,
        baseY: spec.y,
        phase: idx * 1.4,
        rotSpeed: (idx % 2 === 0 ? 1 : -1) * 0.42,
      });
    });

    // 5. Floating 3D Glossy Pink Balloons with curved ribbon strings (10)
    const stringMat = new THREE.MeshStandardMaterial({ color: '#fff5fa', roughness: 0.4, metalness: 0.35 });
    materials.push(stringMat);
    const balloonColors = ['#ff4c9b', '#ff9ecc', '#ffd4e8', '#ff2a85', '#fff5fa', '#ff75b5'];
    const balloons: Array<{ group: THREE.Group; x: number; y: number; z: number; vy: number; phase: number }> = [];
    for (let i = 0; i < 10; i++) {
      const bMat = new THREE.MeshPhysicalMaterial({
        color: balloonColors[i % balloonColors.length],
        roughness: 0.12,
        metalness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      });
      materials.push(bMat);
      const bg = new THREE.Group();
      const bMesh = new THREE.Mesh(balloonGeo, bMat);
      const sMesh = new THREE.Mesh(balloonStrGeo, stringMat);
      bg.add(bMesh, sMesh);
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * randRange(6.2, 15.8);
      const y = randRange(-10, 10);
      const z = randRange(-11, 0.5);
      bg.position.set(x, y, z);
      bg.scale.setScalar(randRange(0.75, 1.18));
      scene.add(bg);
      balloons.push({ group: bg, x, y, z, vy: randRange(0.45, 0.9), phase: randRange(0, Math.PI * 2) });
    }

    // 6. Animated 3D Fluttering Butterflies (8)
    const butterflyBodyMat = new THREE.MeshStandardMaterial({ color: '#c2185b', roughness: 0.35, metalness: 0.4 });
    materials.push(butterflyBodyMat);
    const butterflies: Array<{
      rig: ButterflyRig;
      cx: number;
      cy: number;
      cz: number;
      rx: number;
      ry: number;
      speed: number;
      flapSpeed: number;
      phase: number;
    }> = [];
    const butterflyColors = ['#fff0f6', '#ff85c0', '#ff4d9e', '#ffc2df'];
    for (let i = 0; i < 8; i++) {
      const wMat = new THREE.MeshPhysicalMaterial({
        color: butterflyColors[i % butterflyColors.length],
        emissive: '#ff69b4',
        emissiveIntensity: 0.25,
        roughness: 0.25,
        metalness: 0.18,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      });
      materials.push(wMat);
      const rig = createButterflyRig(wingGeo, wMat, butterflyBodyMat);
      rig.group.scale.setScalar(randRange(0.75, 1.25));
      scene.add(rig.group);
      const side = i % 2 === 0 ? -1 : 1;
      butterflies.push({
        rig,
        cx: side * randRange(4.8, 10.5),
        cy: randRange(-4.0, 4.5),
        cz: randRange(0.5, 5.2),
        rx: randRange(1.8, 3.6),
        ry: randRange(1.1, 2.2),
        speed: randRange(0.45, 0.82),
        flapSpeed: randRange(9.5, 13.5),
        phase: randRange(0, Math.PI * 2),
      });
    }

    // 7. Swirling Instanced 3D Rose Petals (60) + Floating 3D Blossoms (12)
    const petalCount = 60;
    const petalInstMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.48,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    materials.push(petalInstMat);
    const petalInst = new THREE.InstancedMesh(petalGeo, petalInstMat, petalCount);
    petalInst.frustumCulled = false;
    const petalData: PetalData[] = [];
    const petalPalette = ['#ff5ca8', '#ff8cc3', '#ffc2de', '#ff2e88', '#ffe4f0'];
    for (let i = 0; i < petalCount; i++) {
      petalData.push({
        x: randRange(-18, 18),
        y: randRange(-11, 11),
        z: randRange(-10, 7),
        vx: randRange(-0.55, 0.55),
        vy: randRange(-0.55, -0.18),
        vz: randRange(-0.18, 0.18),
        rotX: randRange(0, Math.PI * 2),
        rotY: randRange(0, Math.PI * 2),
        rotZ: randRange(0, Math.PI * 2),
        vRot: randRange(0.7, 1.9),
        scale: randRange(0.7, 1.55),
        phase: randRange(0, Math.PI * 2),
      });
      _color.set(petalPalette[i % petalPalette.length]);
      petalInst.setColorAt(i, _color);
    }
    if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
    scene.add(petalInst);

    // Tiny 3D cherry/rose blossoms
    const blossomPetalMat = new THREE.MeshStandardMaterial({
      color: '#ffd9ec',
      emissive: '#ff85bd',
      emissiveIntensity: 0.18,
      roughness: 0.42,
      side: THREE.DoubleSide,
    });
    const blossomCoreMat = new THREE.MeshStandardMaterial({
      color: '#ffe082',
      emissive: '#ffca28',
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    materials.push(blossomPetalMat, blossomCoreMat);
    const blossoms: Array<{ group: THREE.Group; baseX: number; baseY: number; phase: number; speed: number }> = [];
    for (let i = 0; i < 12; i++) {
      const b = createBlossomGroup(petalGeo, blossomPetalMat, blossomCoreMat);
      const x = randRange(-13, 13);
      const y = randRange(-7, 7);
      const z = randRange(-6, 4.5);
      b.position.set(x, y, z);
      b.scale.setScalar(randRange(0.75, 1.35));
      scene.add(b);
      blossoms.push({ group: b, baseX: x, baseY: y, phase: randRange(0, Math.PI * 2), speed: randRange(0.5, 1.0) });
    }

    // 8. Soft Glowing Light Orbs (20 additive bokeh sprites)
    const orbTex = createSoftOrbTexture();
    textures.push(orbTex);
    const orbSprites: Array<{ sprite: THREE.Sprite; bx: number; by: number; bz: number; phase: number; s: number }> = [];
    const orbColors = ['#ffffff', '#ffd1e6', '#ff85c0', '#ffeef6'];
    for (let i = 0; i < 18; i++) {
      const sm = new THREE.SpriteMaterial({
        map: orbTex,
        color: orbColors[i % orbColors.length],
        transparent: true,
        opacity: randRange(0.14, 0.28),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      materials.push(sm);
      const sp = new THREE.Sprite(sm);
      const bx = randRange(-17, 17);
      const by = randRange(-10, 10);
      const bz = randRange(-16, -4);
      const s = randRange(1.8, 3.8);
      sp.position.set(bx, by, bz);
      sp.scale.set(s, s, 1);
      scene.add(sp);
      orbSprites.push({ sprite: sp, bx, by, bz, phase: randRange(0, Math.PI * 2), s });
    }

    // 9. Sparkling Stars & Glowing Romantic Particles (200 Points moving in varied directions)
    const starTex = createSparkleTexture();
    textures.push(starTex);
    const starCount = 200;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starVel = new Float32Array(starCount * 3);
    const starPalette = ['#ffffff', '#fff0f6', '#ffc2de', '#ff85c0', '#fff8d6'];

    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = randRange(-20, 20);
      starPositions[i * 3 + 1] = randRange(-12, 12);
      starPositions[i * 3 + 2] = randRange(-14, 9);
      starVel[i * 3] = randRange(-0.24, 0.24);
      starVel[i * 3 + 1] = randRange(-0.18, 0.32);
      starVel[i * 3 + 2] = randRange(-0.12, 0.12);
      _color.set(starPalette[i % starPalette.length]);
      starColors[i * 3] = _color.r;
      starColors[i * 3 + 1] = _color.g;
      starColors[i * 3 + 2] = _color.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      map: starTex,
      size: 0.65,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    geometries.push(starGeo);
    materials.push(starMat);
    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.scale.set(camCfg.spreadX, Math.min(camCfg.spreadY, 1.45), 1);
    scene.add(starPoints);

    // 10. Celebration 3D Blooming Roses (12 rising gracefully when YES is clicked)
    const roseInnerMat = new THREE.MeshPhysicalMaterial({
      color: '#e11d74',
      emissive: '#be185d',
      emissiveIntensity: 0.2,
      roughness: 0.34,
      side: THREE.DoubleSide,
    });
    const roseOuterMat = new THREE.MeshPhysicalMaterial({
      color: '#ff6ba9',
      roughness: 0.4,
      side: THREE.DoubleSide,
    });
    const roseLeafMat = new THREE.MeshStandardMaterial({
      color: '#2e8b57',
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    materials.push(roseInnerMat, roseOuterMat, roseLeafMat);
    const celebrationRoses: Array<{ group: THREE.Group; baseX: number; baseY: number; z: number; phase: number }> = [];
    for (let i = 0; i < 12; i++) {
      const rose = createBloomingRoseGroup(petalGeo, roseInnerMat, roseOuterMat, roseLeafMat);
      const side = i % 2 === 0 ? -1 : 1;
      const baseX = side * randRange(5.2, 12.2);
      const baseY = randRange(-5.5, 5.5);
      const z = randRange(0.8, 4.5);
      rose.position.set(baseX, baseY, z);
      rose.scale.setScalar(0.001);
      rose.visible = false;
      scene.add(rose);
      celebrationRoses.push({ group: rose, baseX, baseY, z, phase: i * 0.9 });
    }

    // 11. Celebration 3D Radial Heart Explosion InstancedMesh (48 burst hearts)
    const burstCount = 48;
    const burstMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: '#ff2a85',
      emissiveIntensity: 0.32,
      roughness: 0.14,
      metalness: 0.2,
      clearcoat: 1.0,
    });
    materials.push(burstMat);
    const burstInst = new THREE.InstancedMesh(heartGeo, burstMat, burstCount);
    burstInst.frustumCulled = false;
    const burstData: ExplosionHeartData[] = [];
    for (let i = 0; i < burstCount; i++) {
      burstData.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rotX: 0,
        rotY: 0,
        scale: 0,
        life: 0,
        maxLife: 2.5,
      });
      _color.set(i % 4 === 0 ? '#ffd700' : pinkShades[i % pinkShades.length]);
      burstInst.setColorAt(i, _color);
      _dummy.scale.setScalar(0);
      _dummy.updateMatrix();
      burstInst.setMatrixAt(i, _dummy.matrix);
    }
    if (burstInst.instanceColor) burstInst.instanceColor.needsUpdate = true;
    burstInst.instanceMatrix.needsUpdate = true;
    scene.add(burstInst);

    const trigger3DBurst = () => {
      for (let i = 0; i < burstCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 5.5 + Math.random() * 9.5;
        const d = burstData[i];
        d.active = true;
        d.x = (Math.random() - 0.5) * 1.2;
        d.y = (Math.random() - 0.5) * 1.2;
        d.z = 4.2 + (Math.random() - 0.5) * 1.5;
        d.vx = Math.sin(phi) * Math.cos(theta) * speed;
        d.vy = Math.sin(phi) * Math.sin(theta) * speed + 2.8;
        d.vz = Math.cos(phi) * speed * 0.6;
        d.rotX = Math.random() * Math.PI * 2;
        d.rotY = Math.random() * Math.PI * 2;
        d.scale = 0.42 + Math.random() * 0.65;
        d.life = 0;
        d.maxLife = 2.1 + Math.random() * 1.4;
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize listener (immediately re-renders so software WebGL never leaves a cleared blank frame)
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camCfg = getResponsiveCameraConfig(w, h);
      camera.fov = camCfg.fov;
      camera.far = camCfg.cameraFar;
      camera.aspect = w / h;
      camera.position.z = camCfg.cameraZ;
      camera.updateProjectionMatrix();
      fog.density = camCfg.fogDensity;
      starPoints.scale.set(camCfg.spreadX, Math.min(camCfg.spreadY, 1.45), 1);
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.render(scene, camera);
    };
    window.addEventListener('resize', onResize);

    // Animation loop (elapsed time based, software WebGL paced via afterDraw)
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let simTime = 0;
    let roseBlend = 0;

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const st = stateRef.current;
      const motionFactor = st.reducedMotion ? 0.15 : 1;

      // Exponentially damp speedMultiplier back toward calm baseline (slightly livelier when celebrating)
      const baseSpeed = st.celebrating ? 1.55 : 1.0;
      st.speedMultiplier = THREE.MathUtils.damp(st.speedMultiplier, baseSpeed, 2.1, rawDt);

      const dt = rawDt * st.speedMultiplier * motionFactor;
      simTime += dt;

      if (st.pendingBurst) {
        st.pendingBurst = false;
        trigger3DBurst();
      }

      // Smooth camera parallax + responsive camera Z (exact 18 & scale 1 on desktop >=1024px)
      const targetCamX = (st.pointerX * 0.85 - st.targetShiftX * 0.045) * camCfg.parallaxScale;
      const targetCamY = (-st.pointerY * 0.55 + st.targetShiftY * 0.045) * camCfg.parallaxScale + 0.2;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4.2, rawDt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4.2, rawDt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, camCfg.cameraZ, 6.0, rawDt);
      camera.lookAt(0, 0, 0);

      const sx = camCfg.spreadX;
      const sy = camCfg.spreadY;
      const ambientSy = Math.min(sy, 1.48);

      // Slow ambient sky dome drift
      skyDome.rotation.y += dt * 0.025;

      // Animate instanced floating hearts
      for (let i = 0; i < heartCount; i++) {
        const h = heartData[i];
        h.y += h.vy * dt;
        h.x += (h.vx + Math.sin(simTime * 0.7 + h.phase) * 0.26) * dt;
        h.rotX += h.vRotX * dt;
        h.rotY += h.vRotY * dt;

        if (h.y > 11.5) {
          h.y = -11.5;
          h.x = ((i * 7.13) % 32) - 16;
        }
        if (h.x > 18.5) h.x = -18.5;
        if (h.x < -18.5) h.x = 18.5;

        const pulse = 1 + Math.sin(simTime * 2.1 + h.phase) * 0.06;
        _dummy.position.set(h.x * sx, h.y * ambientSy, h.z);
        _dummy.rotation.set(h.rotX, h.rotY, h.rotZ + Math.sin(simTime + h.phase) * 0.14);
        _dummy.scale.setScalar(h.scale * pulse);
        _dummy.updateMatrix();
        heartInst.setMatrixAt(i, _dummy.matrix);
      }
      heartInst.instanceMatrix.needsUpdate = true;

      // Animate hero rotating glossy hearts
      for (const hh of heroHearts) {
        hh.mesh.rotation.y += hh.speed * dt;
        hh.mesh.rotation.z = Math.sin(simTime * 0.9 + hh.phase) * 0.16;
        hh.mesh.position.y = hh.baseY * sy + Math.sin(simTime * 1.05 + hh.phase) * 0.55;
        hh.mesh.position.x = hh.baseX * sx + Math.cos(simTime * 0.6 + hh.phase) * 0.35;
      }

      // Animate floating mini 3D teddy bears
      for (const td of floatingTeddies) {
        td.group.position.y = td.baseY * sy + Math.sin(simTime * 1.15 + td.phase) * 0.58;
        td.group.position.x = td.baseX * sx + Math.cos(simTime * 0.55 + td.phase) * 0.38;
        td.group.rotation.y = Math.sin(simTime * 0.75 + td.phase) * 0.55;
        td.group.rotation.z = Math.sin(simTime * 1.1 + td.phase) * 0.14;
      }

      // Animate floating 3D pink balloons
      for (const bl of balloons) {
        bl.y += bl.vy * dt;
        if (bl.y > 12.2) bl.y = -12.2;
        bl.group.position.set(
          bl.x * sx + Math.sin(simTime * 0.8 + bl.phase) * 0.45,
          bl.y * ambientSy,
          bl.z,
        );
        bl.group.rotation.z = Math.sin(simTime * 1.2 + bl.phase) * 0.11;
        bl.group.rotation.y = Math.sin(simTime * 0.5 + bl.phase) * 0.35;
      }

      // Animate fluttering 3D butterflies
      for (const bf of butterflies) {
        const t = simTime * bf.speed + bf.phase;
        const nx = bf.cx * sx + Math.sin(t) * bf.rx * sx;
        const ny = bf.cy * sy + Math.sin(t * 2) * bf.ry * 0.55;
        const nz = bf.cz + Math.cos(t) * 1.4;
        const dx = Math.cos(t) * bf.rx;
        const dz = -Math.sin(t) * 1.4;
        bf.rig.group.position.set(nx, ny, nz);
        bf.rig.group.rotation.y = Math.atan2(dx, dz);
        bf.rig.group.rotation.x = Math.cos(t * 2) * 0.18;

        const flap = Math.sin(simTime * bf.flapSpeed + bf.phase) * 0.88 + 0.12;
        bf.rig.leftWing.rotation.z = -flap;
        bf.rig.rightWing.rotation.z = flap;
      }

      // Animate swirling instanced 3D rose petals
      for (let i = 0; i < petalCount; i++) {
        const p = petalData[i];
        p.x += (p.vx + Math.sin(simTime * 1.3 + p.phase) * 0.4) * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rotX += p.vRot * dt;
        p.rotY += p.vRot * 0.75 * dt;
        p.rotZ += p.vRot * 0.5 * dt;

        if (p.y < -11.5) p.y = 11.5;
        if (p.x > 19) p.x = -19;
        if (p.x < -19) p.x = 19;

        _dummy.position.set(p.x * sx, p.y * ambientSy, p.z);
        _dummy.rotation.set(p.rotX, p.rotY, p.rotZ);
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        petalInst.setMatrixAt(i, _dummy.matrix);
      }
      petalInst.instanceMatrix.needsUpdate = true;

      // Animate floating tiny blossoms
      for (const bl of blossoms) {
        bl.group.position.x = bl.baseX * sx;
        bl.group.position.y = bl.baseY * ambientSy + Math.sin(simTime * bl.speed + bl.phase) * 0.5;
        bl.group.rotation.z += dt * 0.45;
        bl.group.rotation.x = Math.sin(simTime * 0.8 + bl.phase) * 0.38;
      }

      // Animate glowing light orbs
      for (const o of orbSprites) {
        o.sprite.position.x = o.bx * sx + Math.sin(simTime * 0.32 + o.phase) * 1.2;
        o.sprite.position.y = o.by * ambientSy + Math.cos(simTime * 0.28 + o.phase) * 0.9;
        const pulse = 1 + Math.sin(simTime * 1.2 + o.phase) * 0.14;
        o.sprite.scale.set(o.s * pulse, o.s * pulse, 1);
      }

      // Animate twinkling stars moving in multi-directions
      const posAttr = starGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < starCount; i++) {
        const ix = i * 3;
        arr[ix] += starVel[ix] * dt;
        arr[ix + 1] += starVel[ix + 1] * dt;
        arr[ix + 2] += starVel[ix + 2] * dt;
        if (arr[ix] > 20) arr[ix] = -20;
        if (arr[ix] < -20) arr[ix] = 20;
        if (arr[ix + 1] > 12) arr[ix + 1] = -12;
        if (arr[ix + 1] < -12) arr[ix + 1] = 12;
      }
      posAttr.needsUpdate = true;
      starMat.size = 0.62 + Math.sin(simTime * 2.4) * 0.08;

      // Animate celebration blooming 3D roses
      roseBlend = THREE.MathUtils.damp(roseBlend, st.celebrating ? 1 : 0, 3.0, rawDt);
      for (const r of celebrationRoses) {
        if (roseBlend > 0.01) {
          r.group.visible = true;
          const s = roseBlend * (1.15 + Math.sin(simTime * 1.6 + r.phase) * 0.12);
          r.group.scale.setScalar(s);
          r.group.position.x = r.baseX * sx;
          r.group.position.y = r.baseY * sy + Math.sin(simTime * 1.2 + r.phase) * 0.65;
          r.group.rotation.y += dt * 0.55;
          r.group.rotation.x = 0.45 + Math.sin(simTime * 0.9 + r.phase) * 0.18;
        } else {
          r.group.visible = false;
        }
      }

      // Animate 3D radial heart explosion burst
      let anyBurst = false;
      for (let i = 0; i < burstCount; i++) {
        const d = burstData[i];
        if (!d.active) continue;
        anyBurst = true;
        d.life += rawDt;
        if (d.life >= d.maxLife) {
          d.active = false;
          _dummy.scale.setScalar(0);
          _dummy.updateMatrix();
          burstInst.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        d.vy -= 4.8 * rawDt; // gentle dreamy gravity
        d.x += d.vx * rawDt;
        d.y += d.vy * rawDt;
        d.z += d.vz * rawDt;
        d.rotX += 2.4 * rawDt;
        d.rotY += 3.1 * rawDt;

        const progress = d.life / d.maxLife;
        const fade = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;
        _dummy.position.set(d.x, d.y, d.z);
        _dummy.rotation.set(d.rotX, d.rotY, 0);
        _dummy.scale.setScalar(Math.max(0, d.scale * fade));
        _dummy.updateMatrix();
        burstInst.setMatrixAt(i, _dummy.matrix);
      }
      if (anyBurst) {
        burstInst.instanceMatrix.needsUpdate = true;
      }

      // Gentle orbiting point lights for living romantic sheen
      softGlowLight1.position.x = -8 + Math.sin(simTime * 0.45) * 3;
      softGlowLight1.position.y = 4.5 + Math.cos(simTime * 0.35) * 2.5;
      softGlowLight2.position.x = 8 + Math.cos(simTime * 0.42) * 3;
      softGlowLight2.position.y = -3.5 + Math.sin(simTime * 0.38) * 2.2;

      renderer.render(scene, camera);

      if (disposed) return;
      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          timerId = id;
        }, 90);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        data-testid="world-3d-fallback"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, #fff0f7 0%, #ffc2de 38%, #ff85c0 72%, #ff4c9b 100%)',
        }}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="world-3d-canvas"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      aria-hidden="true"
    />
  );
}
