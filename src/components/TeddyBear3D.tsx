import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createContactShadowTexture,
  createPlushFurBumpTexture,
  detectSoftwareWebGL,
  scheduleAfterDraw,
} from '../three/glHelpers';
import { createHeroTeddyBearRig } from '../three/geometries';
import type { TeddyMood } from '../utils/runaway';

interface TeddyBear3DProps {
  mood: TeddyMood;
  heldItem?: 'heart' | 'letter';
  sizeClassName?: string;
  onBoop?: (clientX: number, clientY: number) => void;
}

export function TeddyBear3D({
  mood,
  heldItem = 'heart',
  sizeClassName = 'w-44 h-40 sm:w-52 sm:h-44',
  onBoop,
}: TeddyBear3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  const stateRef = useRef({
    mood,
    pointerX: 0,
    pointerY: 0,
    boopPulse: 0,
    reducedMotion: false,
  });

  useEffect(() => {
    stateRef.current.mood = mood;
    if (mood === 'surprised' || mood === 'zoom' || mood === 'giggle' || mood === 'boop') {
      stateRef.current.boopPulse = 1.0;
    }
  }, [mood]);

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
        alpha: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: isSoftwareGl,
      });
    } catch {
      setFallback(true);
      return;
    }

    const w = container.clientWidth || 208;
    const h = container.clientHeight || 176;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => e.preventDefault();
    canvas.addEventListener('webglcontextlost', onContextLost);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      stateRef.current.pointerX = Math.max(-1, Math.min(1, (e.clientX - cx) / 360));
      stateRef.current.pointerY = Math.max(-1, Math.min(1, (e.clientY - cy) / 300));
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 30);
    camera.position.set(0, 1.55, 5.15);
    camera.lookAt(0, 1.15, 0);

    // PMREM studio environment so glossy eyes, golden bow clasp & clearcoat heart sparkle
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Warm/cool 3-point lighting rig calibrated for lush plush contrast
    const hemi = new THREE.HemisphereLight(0xfff4f9, 0xd81b60, 0.92);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff2e4, 1.48);
    key.position.set(3.4, 5.2, 4.8);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(512, 512);
      key.shadow.camera.left = -2.2;
      key.shadow.camera.right = 2.2;
      key.shadow.camera.top = 2.8;
      key.shadow.camera.bottom = -1.5;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
    }
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xff1476, 1.05);
    rim.position.set(-3.5, 2.8, -3.5);
    scene.add(rim);

    const heartGlow = new THREE.PointLight(0xff1476, 2.1, 5.0, 1.5);
    heartGlow.position.set(0, 1.0, 1.65);
    scene.add(heartGlow);

    // Build plush bump & contact shadow textures + hero teddy rig
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const furBump = createPlushFurBumpTexture(Math.min(maxAniso, 8));
    const shadowTex = createContactShadowTexture();
    const rig = createHeroTeddyBearRig(furBump, shadowTex, heldItem);
    rig.root.position.set(0, -0.08, 0);
    scene.add(rig.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver(() => {
      const nw = container.clientWidth || 208;
      const nh = container.clientHeight || 176;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const st = stateRef.current;
      const m = st.reducedMotion ? 0.15 : 1;
      elapsed += dt * m;
      st.boopPulse = THREE.MathUtils.damp(st.boopPulse, 0, 5.5, dt);

      const moodNow = st.mood;
      const isCeleb = moodNow === 'celebrating';
      const isHoverYes = moodNow === 'hoverYes';
      const isShy = moodNow === 'shy';
      const isSurprised = moodNow === 'surprised' || moodNow === 'zoom';
      const isGiggle = moodNow === 'giggle';

      // Breathing & vertical bounce
      const bounce = isCeleb
        ? Math.abs(Math.sin(elapsed * 5.2)) * 0.28
        : isHoverYes
          ? Math.abs(Math.sin(elapsed * 4.0)) * 0.1
          : isSurprised
            ? Math.sin(elapsed * 12) * 0.06 + st.boopPulse * 0.18
            : Math.sin(elapsed * 2.2) * 0.045;

      rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, 0.84 + bounce, 10, dt);

      // Squash & stretch on boop / jump
      const stretch = 1 + st.boopPulse * 0.09 + (isCeleb ? Math.sin(elapsed * 10.4) * 0.04 : 0);
      const squash = 1 / Math.sqrt(stretch);
      rig.bodyGroup.scale.set(squash, stretch, squash);

      // Whole teddy playful sway or joyful celebration wiggle
      const targetRootRotY = isCeleb
        ? Math.sin(elapsed * 2.8) * 0.42
        : st.pointerX * 0.2 + Math.sin(elapsed * 1.1) * 0.08;
      rig.root.rotation.y = THREE.MathUtils.damp(rig.root.rotation.y, targetRootRotY, 6, dt);

      // Head tracking + expressive mood tilts
      const targetHeadRotY = isShy
        ? -0.32
        : isGiggle
          ? Math.sin(elapsed * 9) * 0.18
          : st.pointerX * 0.36;
      const targetHeadRotX = isShy
        ? 0.22
        : isSurprised
          ? -0.14
          : st.pointerY * 0.18 + Math.sin(elapsed * 1.8) * 0.04;
      const targetHeadRotZ = isCeleb
        ? Math.sin(elapsed * 5.2) * 0.16
        : isHoverYes
          ? 0.14
          : isGiggle
            ? Math.sin(elapsed * 9) * 0.14
            : Math.sin(elapsed * 1.3) * 0.06;

      rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, targetHeadRotY, 8, dt);
      rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, targetHeadRotX, 8, dt);
      rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, targetHeadRotZ, 8, dt);

      // Ear wiggles
      const earWiggle = isCeleb ? Math.sin(elapsed * 9) * 0.18 : isSurprised ? 0.2 : Math.sin(elapsed * 2.6) * 0.05;
      rig.leftEar.rotation.z = earWiggle;
      rig.rightEar.rotation.z = -earWiggle;

      // Arms hugging heart vs cheering up in celebration vs shyly peeking
      const armLift = isCeleb
        ? -0.45 - Math.sin(elapsed * 6.5) * 0.2
        : isSurprised
          ? -0.28
          : isShy
            ? -0.52
            : isHoverYes
              ? -0.12
              : Math.sin(elapsed * 2.4) * 0.04;
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, armLift, 9, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, armLift, 9, dt);

      // Beating glowing 3D heart or gently presented sealed love letter in teddy's paws
      const heartRate = isCeleb ? 6.2 : isHoverYes ? 5.2 : 3.1;
      const beat =
        heldItem === 'letter'
          ? 1 + Math.sin(elapsed * 2.6) * 0.045 + st.boopPulse * 0.08
          : 1 +
            Math.pow(Math.max(0, Math.sin(elapsed * heartRate)), 3) *
              (isCeleb || isHoverYes ? 0.2 : 0.11);
      rig.heartGroup.scale.setScalar(beat);
      rig.heartGroup.position.y = THREE.MathUtils.damp(
        rig.heartGroup.position.y,
        heldItem === 'letter' ? 0.06 + Math.sin(elapsed * 2.2) * 0.025 : isCeleb ? 0.22 : isHoverYes ? 0.1 : 0.04,
        8,
        dt,
      );
      rig.heartGroup.rotation.y =
        heldItem === 'letter'
          ? Math.sin(elapsed * 1.6) * 0.18
          : isCeleb
            ? elapsed * 2.2
            : Math.sin(elapsed * 1.9) * 0.16;

      rig.heartMaterial.emissiveIntensity = isCeleb ? 0.68 : isHoverYes ? 0.56 : 0.34 + (beat - 1) * 1.2;
      heartGlow.intensity = isCeleb ? 4.2 : isHoverYes ? 3.5 : 2.3;

      // Blush cheeks glow warmer when shy, hovering YES, or celebrating
      const blushMat = rig.leftBlush.material as THREE.MeshBasicMaterial;
      const targetBlush = isCeleb || isShy || isHoverYes ? 0.72 : 0.42;
      blushMat.opacity = THREE.MathUtils.damp(blushMat.opacity, targetBlush, 6, dt);

      // Subtle rose-gold halo ring visible when hovering YES or celebrating
      const haloMat = rig.haloRing.material as THREE.MeshStandardMaterial;
      const targetHalo = isCeleb ? 0.78 : isHoverYes ? 0.48 : 0.0;
      haloMat.opacity = THREE.MathUtils.damp(haloMat.opacity, targetHalo, 5, dt);
      rig.haloRing.rotation.z = elapsed * 0.6;
      const hs = isCeleb ? 1.08 + Math.sin(elapsed * 3.5) * 0.05 : 0.96;
      rig.haloRing.scale.setScalar(hs);

      // Feet gentle wiggle
      rig.leftLeg.rotation.x = isCeleb ? Math.sin(elapsed * 6.5) * 0.22 : Math.sin(elapsed * 1.8) * 0.04;
      rig.rightLeg.rotation.x = isCeleb ? -Math.sin(elapsed * 6.5) * 0.22 : -Math.sin(elapsed * 1.8) * 0.04;

      renderer.render(scene, camera);

      if (disposed) return;
      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          timerId = id;
        }, 95);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      rig.disposables.forEach((d) => d.dispose());
      furBump.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [heldItem]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    stateRef.current.boopPulse = 1.0;
    onBoop?.(e.clientX, e.clientY);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={
        heldItem === 'letter'
          ? 'Boop the cute 3D teddy bear holding a love letter'
          : 'Boop the cute 3D teddy bear holding a heart'
      }
      data-testid="teddy-bear-3d"
      data-held-item={heldItem}
      data-mood={mood}
      className={`relative mx-auto block select-none rounded-full focus-visible:outline-2 focus-visible:outline-pink-500 transition-transform duration-200 hover:scale-105 active:scale-95 ${sizeClassName}`}
    >
      {/* Soft radial pink aura behind the 3D teddy */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-full"
        style={{
          background:
            mood === 'celebrating'
              ? 'radial-gradient(circle, rgba(255,42,133,0.34) 0%, rgba(255,158,204,0.2) 52%, rgba(255,255,255,0) 76%)'
              : 'radial-gradient(circle, rgba(255,105,180,0.24) 0%, rgba(255,194,222,0.16) 55%, rgba(255,255,255,0) 76%)',
        }}
      />
      {fallback ? (
        <span className="flex h-full w-full items-center justify-center text-7xl animate-heartbeat" aria-hidden="true">
          🧸
        </span>
      ) : (
        <div ref={mountRef} className="relative h-full w-full pointer-events-none" />
      )}
    </button>
  );
}
