import * as THREE from 'three';

/**
 * Iconic plump beveled 3D heart pointing DOWN (lobes at +Y, tip at -Y).
 */
export function createHeartGeometry(scale = 1, curveSegments = 18, bevelSegments = 4): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.56 * scale);
  shape.bezierCurveTo(
    0.18 * scale,
    -0.44 * scale,
    0.66 * scale,
    -0.06 * scale,
    0.66 * scale,
    0.27 * scale,
  );
  shape.bezierCurveTo(
    0.66 * scale,
    0.58 * scale,
    0.24 * scale,
    0.68 * scale,
    0,
    0.30 * scale,
  );
  shape.bezierCurveTo(
    -0.24 * scale,
    0.68 * scale,
    -0.66 * scale,
    0.58 * scale,
    -0.66 * scale,
    0.27 * scale,
  );
  shape.bezierCurveTo(
    -0.66 * scale,
    -0.06 * scale,
    -0.18 * scale,
    -0.44 * scale,
    0,
    -0.56 * scale,
  );

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22 * scale,
    bevelEnabled: true,
    bevelThickness: 0.18 * scale,
    bevelSize: 0.11 * scale,
    bevelSegments,
    curveSegments,
  });
  geometry.center();
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Sculpted teardrop 3D glossy balloon via LatheGeometry (with knotted neck at bottom).
 */
export function createBalloonGeometry(scale = 1): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.82 * scale),
    new THREE.Vector2(0.09 * scale, -0.78 * scale),
    new THREE.Vector2(0.055 * scale, -0.68 * scale),
    new THREE.Vector2(0.18 * scale, -0.54 * scale),
    new THREE.Vector2(0.42 * scale, -0.26 * scale),
    new THREE.Vector2(0.56 * scale, 0.08 * scale),
    new THREE.Vector2(0.55 * scale, 0.40 * scale),
    new THREE.Vector2(0.42 * scale, 0.66 * scale),
    new THREE.Vector2(0.19 * scale, 0.80 * scale),
    new THREE.Vector2(0.001, 0.84 * scale),
  ];
  const geo = new THREE.LatheGeometry(pts, 22);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Delicate curling ribbon string for floating 3D balloons.
 */
export function createBalloonStringGeometry(length = 1.65): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(0.09, -0.78 - length * 0.28, 0.05),
    new THREE.Vector3(-0.08, -0.78 - length * 0.6, -0.04),
    new THREE.Vector3(0.06, -0.78 - length * 0.85, 0.06),
    new THREE.Vector3(-0.02, -0.78 - length, 0),
  ]);
  return new THREE.TubeGeometry(curve, 16, 0.014, 5, false);
}

/**
 * Gently cupped 3D rose petal geometry for swirling instanced petals and blossoms.
 * Uses clamped coordinates so normals and bounding spheres are always finite.
 */
export function createRosePetalGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.28, 0.34, 4, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Clamp strictly to [0, 1] to prevent Math.pow(negativeEpsilon, frac) === NaN
    const ny = Math.max(0, Math.min(1, (y + 0.17) / 0.34));
    const widthProfile = Math.sin(Math.pow(ny, 0.72) * Math.PI) * 1.12 + 0.12;
    const sx = x * widthProfile;
    // Soft romantic cup curvature
    const sz = -(sx * sx) * 0.42 + Math.sin(ny * Math.PI) * 0.045;
    pos.setXYZ(i, sx, y, sz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * 5-petal 3D pink cherry/rose blossom group.
 */
export function createBlossomGroup(
  petalGeo: THREE.BufferGeometry,
  petalMat: THREE.Material,
  centerMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.position.set(Math.cos(angle) * 0.14, Math.sin(angle) * 0.14, 0);
    petal.rotation.z = angle - Math.PI / 2;
    petal.rotation.x = 0.25;
    group.add(petal);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), centerMat);
  core.position.z = 0.04;
  group.add(core);
  return group;
}

/**
 * Multi-layered blooming 3D rose for celebration mode.
 */
export function createBloomingRoseGroup(
  petalGeo: THREE.BufferGeometry,
  innerMat: THREE.Material,
  outerMat: THREE.Material,
  leafMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();

  // Inner tight spiral
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.Mesh(petalGeo, innerMat);
    p.scale.set(0.7, 0.72, 0.7);
    p.position.set(Math.cos(a) * 0.09, 0.08, Math.sin(a) * 0.09);
    p.rotation.y = -a + Math.PI / 2;
    p.rotation.x = -0.35;
    group.add(p);
  }

  // Mid whorl
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.35;
    const p = new THREE.Mesh(petalGeo, innerMat);
    p.scale.set(1.05, 1.0, 1.0);
    p.position.set(Math.cos(a) * 0.19, 0.04, Math.sin(a) * 0.19);
    p.rotation.y = -a + Math.PI / 2;
    p.rotation.x = -0.72;
    group.add(p);
  }

  // Outer lush petals
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.15;
    const p = new THREE.Mesh(petalGeo, outerMat);
    p.scale.set(1.32, 1.18, 1.1);
    p.position.set(Math.cos(a) * 0.29, -0.02, Math.sin(a) * 0.29);
    p.rotation.y = -a + Math.PI / 2;
    p.rotation.x = -1.12;
    group.add(p);
  }

  // Delicate calyx leaves underneath
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leaf = new THREE.Mesh(petalGeo, leafMat);
    leaf.scale.set(0.85, 1.1, 0.8);
    leaf.position.set(Math.cos(a) * 0.26, -0.14, Math.sin(a) * 0.26);
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = -1.48;
    group.add(leaf);
  }

  return group;
}

export interface ButterflyRig {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
}

/**
 * Shared graceful half-wing butterfly geometry (right side +X, mirrored for left).
 */
export function createButterflyWingGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.04);
  // Upper forewing
  shape.bezierCurveTo(0.18, 0.34, 0.56, 0.36, 0.52, 0.08);
  shape.bezierCurveTo(0.48, -0.04, 0.24, -0.04, 0.06, -0.02);
  // Lower hindwing
  shape.bezierCurveTo(0.28, -0.08, 0.38, -0.32, 0.16, -0.34);
  shape.bezierCurveTo(0.04, -0.34, 0.01, -0.18, 0, -0.05);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 10);
}

/**
 * Composite 3D fluttering butterfly with articulated left & right wings.
 */
export function createButterflyRig(
  wingGeo: THREE.BufferGeometry,
  wingMat: THREE.Material,
  bodyMat: THREE.Material,
): ButterflyRig {
  const group = new THREE.Group();

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.28, 4, 8), bodyMat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), bodyMat);
  head.position.set(0, 0.01, 0.18);
  group.add(head);

  const rightWing = new THREE.Group();
  const rwMesh = new THREE.Mesh(wingGeo, wingMat);
  rwMesh.rotation.x = -Math.PI / 2;
  rightWing.add(rwMesh);
  group.add(rightWing);

  const leftWing = new THREE.Group();
  const lwMesh = new THREE.Mesh(wingGeo, wingMat);
  lwMesh.rotation.x = -Math.PI / 2;
  lwMesh.scale.x = -1;
  leftWing.add(lwMesh);
  group.add(leftWing);

  return { group, leftWing, rightWing };
}

export interface TeddyBearRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  heartGroup: THREE.Group;
  heartMaterial: THREE.MeshPhysicalMaterial;
  leftBlush: THREE.Mesh;
  rightBlush: THREE.Mesh;
  bowGroup: THREE.Group;
  haloRing: THREE.Mesh;
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Hero 18+ part composite procedural 3D plush Teddy Bear holding a glowing beveled 3D heart.
 * Pivoted at bottom-center (y = 0) so it rests cleanly on its soft contact shadow.
 */
export function createHeroTeddyBearRig(
  furBump: THREE.Texture,
  shadowTex: THREE.Texture,
  heldItem: 'heart' | 'letter' = 'heart',
): TeddyBearRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Distinct PBR materials with >= 0.25 roughness variation across adjacent components
  const furMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#df87b0'), // Warm strawberry-rose plush fur with strong figure-ground contrast
      roughness: 0.88,
      metalness: 0.0,
      bumpMap: furBump,
      bumpScale: 0.032,
      sheen: 0.55,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color('#ffe0ee'),
    }),
  );

  const creamMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#fff1f7'), // Silky pearl cream snout, belly, inner ears, paws
      roughness: 0.82,
      metalness: 0.0,
      bumpMap: furBump,
      bumpScale: 0.015,
      sheen: 0.4,
      sheenColor: new THREE.Color('#ffffff'),
    }),
  );

  const innerPinkMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f04e98'),
      roughness: 0.72,
      metalness: 0.0,
    }),
  );

  const eyeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#190711'),
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );

  const catchlightMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );

  const noseMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#c2185b'),
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    }),
  );

  const blushMat = track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff2e88'),
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );

  const satinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e11d74'),
      roughness: 0.26,
      metalness: 0.2,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    }),
  );

  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffcf66'),
      roughness: 0.22,
      metalness: 0.88,
    }),
  );

  const heartMaterial = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e60067'),
      emissive: new THREE.Color('#d81b60'),
      emissiveIntensity: 0.3,
      roughness: 0.1,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 0.95,
    }),
  );

  const root = new THREE.Group();

  // Soft contact shadow disc at y = 0.015
  const shadowGeo = track(new THREE.CircleGeometry(1.18, 28));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  root.add(shadowDisc);

  // Subtle celebratory rose-gold halo ring (scales up during celebration/hoverYes)
  const haloGeo = track(new THREE.TorusGeometry(1.08, 0.025, 10, 48));
  const haloMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffd4e8'),
      emissive: new THREE.Color('#ff5ca8'),
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.8,
      transparent: true,
      opacity: 0.0,
    }),
  );
  const haloRing = new THREE.Mesh(haloGeo, haloMat);
  haloRing.position.set(0, 1.22, -0.45);
  root.add(haloRing);

  // Body group (pivots gently for breathing & bouncing)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.84, 0);
  root.add(bodyGroup);

  // 1. Plump torso
  const torsoGeo = track(new THREE.SphereGeometry(0.68, 24, 20));
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.scale.set(1.02, 1.08, 0.92);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // 2. Cream belly patch
  const bellyGeo = track(new THREE.SphereGeometry(0.46, 18, 16));
  const belly = new THREE.Mesh(bellyGeo, creamMat);
  belly.scale.set(0.95, 1.02, 0.55);
  belly.position.set(0, -0.04, 0.41);
  bodyGroup.add(belly);

  // 3. Cute fluffy pom-pom tail at back
  const tailGeo = track(new THREE.SphereGeometry(0.18, 12, 12));
  const tail = new THREE.Mesh(tailGeo, creamMat);
  tail.position.set(0, -0.34, -0.60);
  bodyGroup.add(tail);

  // 4. Satin bow tie with golden rose clasp at neck
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.58, 0.44);
  const bowWingGeo = track(new THREE.ConeGeometry(0.15, 0.30, 12));
  const bowLeft = new THREE.Mesh(bowWingGeo, satinMat);
  bowLeft.rotation.z = -Math.PI / 2 + 0.14;
  bowLeft.scale.set(1, 1, 0.55);
  bowLeft.position.set(-0.15, 0, 0);
  bowGroup.add(bowLeft);

  const bowRight = new THREE.Mesh(bowWingGeo, satinMat);
  bowRight.rotation.z = Math.PI / 2 - 0.14;
  bowRight.scale.set(1, 1, 0.55);
  bowRight.position.set(0.15, 0, 0);
  bowGroup.add(bowRight);

  const bowKnotGeo = track(new THREE.SphereGeometry(0.085, 12, 12));
  const bowKnot = new THREE.Mesh(bowKnotGeo, goldMat);
  bowKnot.position.set(0, 0, 0.03);
  bowGroup.add(bowKnot);
  bodyGroup.add(bowGroup);

  // 5. Sitting chubby legs with cream & pink heart paw pads
  const legGeo = track(new THREE.CapsuleGeometry(0.24, 0.24, 8, 14));
  const padGeo = track(new THREE.CircleGeometry(0.16, 16));
  const toeGeo = track(new THREE.SphereGeometry(0.042, 8, 8));

  const buildLeg = (side: -1 | 1): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.44, -0.50, 0.34);

    const legMesh = new THREE.Mesh(legGeo, furMat);
    legMesh.rotation.x = Math.PI / 2 - 0.22;
    legMesh.rotation.z = -side * 0.24;
    legMesh.castShadow = true;
    legGroup.add(legMesh);

    const sole = new THREE.Mesh(padGeo, creamMat);
    sole.position.set(side * 0.06, -0.05, 0.36);
    sole.rotation.y = side * 0.24;
    sole.rotation.x = -0.18;
    legGroup.add(sole);

    const innerPad = new THREE.Mesh(padGeo, innerPinkMat);
    innerPad.scale.setScalar(0.55);
    innerPad.position.set(side * 0.065, -0.075, 0.368);
    innerPad.rotation.copy(sole.rotation);
    legGroup.add(innerPad);

    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(toeGeo, innerPinkMat);
      toe.scale.set(1, 1, 0.45);
      toe.position.set(
        side * 0.06 + t * 0.075,
        0.045 - Math.abs(t) * 0.015,
        0.355 - Math.abs(t) * 0.01,
      );
      legGroup.add(toe);
    }

    return legGroup;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // 6. Articulated arms hugging the glowing 3D heart
  const armGeo = track(new THREE.CapsuleGeometry(0.20, 0.36, 8, 14));
  const pawTipGeo = track(new THREE.SphereGeometry(0.14, 12, 12));

  const buildArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.56, 0.28, 0.14);

    const armMesh = new THREE.Mesh(armGeo, furMat);
    armMesh.position.set(-side * 0.08, -0.16, 0.26);
    armMesh.rotation.x = 1.05;
    armMesh.rotation.z = side * 0.42;
    armMesh.castShadow = true;
    armPivot.add(armMesh);

    const paw = new THREE.Mesh(pawTipGeo, creamMat);
    paw.scale.set(0.95, 0.85, 0.7);
    paw.position.set(-side * 0.20, -0.25, 0.49);
    armPivot.add(paw);

    return armPivot;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyGroup.add(leftArm, rightArm);

  // 7. Glowing beveled 3D Heart OR sealed Love Letter cradled in the teddy's paws
  const heartGroup = new THREE.Group();
  heartGroup.position.set(0, 0.04, 0.72);
  if (heldItem === 'letter') {
    // Ivory-blush plush-scale envelope body
    const envBodyMat = track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#fff7fb'),
        emissive: new THREE.Color('#ffd0e5'),
        emissiveIntensity: 0.14,
        roughness: 0.42,
        metalness: 0.04,
        clearcoat: 0.28,
        clearcoatRoughness: 0.35,
      }),
    );
    const envFlapMat = track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#ffe1ef'),
        emissive: new THREE.Color('#ff9ec7'),
        emissiveIntensity: 0.16,
        roughness: 0.38,
        metalness: 0.06,
        clearcoat: 0.32,
      }),
    );
    const envTrimMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#f472b6'),
        roughness: 0.4,
        metalness: 0.18,
      }),
    );

    const envGeo = track(new THREE.BoxGeometry(0.84, 0.56, 0.11));
    const envBody = new THREE.Mesh(envGeo, envBodyMat);
    envBody.castShadow = true;
    heartGroup.add(envBody);

    // Delicate pink rim border slightly behind front face
    const rimGeo = track(new THREE.BoxGeometry(0.88, 0.60, 0.06));
    const rimMesh = new THREE.Mesh(rimGeo, envTrimMat);
    rimMesh.position.z = -0.015;
    heartGroup.add(rimMesh);

    // Triangular front envelope flap
    const flapShape = new THREE.Shape();
    flapShape.moveTo(-0.41, 0.27);
    flapShape.lineTo(0.41, 0.27);
    flapShape.lineTo(0, -0.04);
    flapShape.closePath();
    const flapGeo = track(
      new THREE.ExtrudeGeometry(flapShape, {
        depth: 0.025,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      }),
    );
    const flapMesh = new THREE.Mesh(flapGeo, envFlapMat);
    flapMesh.position.z = 0.05;
    heartGroup.add(flapMesh);

    // Glossy crimson-pink wax heart seal pinned to the flap point
    const sealGeo = track(createHeartGeometry(0.21, 16, 4));
    const sealMesh = new THREE.Mesh(sealGeo, heartMaterial);
    sealMesh.position.set(0, -0.03, 0.105);
    sealMesh.castShadow = true;
    heartGroup.add(sealMesh);

    // Subtle tiny sparkle gem on the wax seal
    const gemGeo = track(new THREE.OctahedronGeometry(0.036, 0));
    const gemMat = track(
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }),
    );
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.set(0.07, 0.05, 0.17);
    heartGroup.add(gem);

    heartGroup.rotation.z = -0.05;
  } else {
    const heartGeo = track(createHeartGeometry(0.56, 20, 5));
    const heartMesh = new THREE.Mesh(heartGeo, heartMaterial);
    heartMesh.castShadow = true;
    heartGroup.add(heartMesh);

    // Delicate golden sparkle gem pinned near top-right lobe of heart
    const gemGeo = track(new THREE.OctahedronGeometry(0.055, 0));
    const gemMat = track(
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
    );
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.set(0.19, 0.19, 0.18);
    gem.scale.set(0.8, 1.3, 0.5);
    heartGroup.add(gem);
  }
  bodyGroup.add(heartGroup);

  // 8. Expressive head group (tracks mouse & tilts playfully)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.06, 0.02);
  bodyGroup.add(headGroup);

  const headGeo = track(new THREE.SphereGeometry(0.64, 24, 20));
  const headMesh = new THREE.Mesh(headGeo, furMat);
  headMesh.scale.set(1.08, 0.96, 0.98);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Cute top hair-tuft curl
  const tuftGeo = track(new THREE.SphereGeometry(0.10, 10, 10));
  const tuft = new THREE.Mesh(tuftGeo, furMat);
  tuft.scale.set(0.8, 1.25, 0.8);
  tuft.position.set(0.03, 0.61, 0.08);
  tuft.rotation.z = -0.3;
  headGroup.add(tuft);

  // Double-layered rounded ears
  const earOuterGeo = track(new THREE.SphereGeometry(0.24, 16, 14));
  const earInnerGeo = track(new THREE.SphereGeometry(0.145, 14, 12));

  const buildEar = (side: -1 | 1): THREE.Group => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.52, 0.48, -0.02);

    const outer = new THREE.Mesh(earOuterGeo, furMat);
    outer.scale.set(1.0, 1.0, 0.52);
    outer.castShadow = true;
    ear.add(outer);

    const inner = new THREE.Mesh(earInnerGeo, innerPinkMat);
    inner.scale.set(1.0, 1.0, 0.40);
    inner.position.set(0, -0.01, 0.082);
    ear.add(inner);

    return ear;
  };

  const leftEar = buildEar(-1);
  const rightEar = buildEar(1);
  headGroup.add(leftEar, rightEar);

  // Creamy plush snout
  const snoutGeo = track(new THREE.SphereGeometry(0.24, 16, 14));
  const snout = new THREE.Mesh(snoutGeo, creamMat);
  snout.scale.set(1.18, 0.86, 0.85);
  snout.position.set(0, -0.10, 0.53);
  headGroup.add(snout);

  // Rosy button heart-like nose
  const noseGeo = track(new THREE.SphereGeometry(0.095, 14, 12));
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.scale.set(1.22, 0.82, 0.72);
  nose.position.set(0, -0.015, 0.72);
  headGroup.add(nose);

  // Sweet curved smile (two gentle tube arcs)
  const smileMat = track(new THREE.MeshBasicMaterial({ color: 0x6b1438 }));
  const leftSmileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, -0.08, 0.72),
    new THREE.Vector3(-0.06, -0.17, 0.71),
    new THREE.Vector3(-0.125, -0.125, 0.67),
  );
  const rightSmileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, -0.08, 0.72),
    new THREE.Vector3(0.06, -0.17, 0.71),
    new THREE.Vector3(0.125, -0.125, 0.67),
  );
  const leftSmileGeo = track(new THREE.TubeGeometry(leftSmileCurve, 10, 0.014, 6, false));
  const rightSmileGeo = track(new THREE.TubeGeometry(rightSmileCurve, 10, 0.014, 6, false));
  headGroup.add(new THREE.Mesh(leftSmileGeo, smileMat), new THREE.Mesh(rightSmileGeo, smileMat));

  // Glossy obsidian button eyes with dual sparkling catchlights
  const eyeGeo = track(new THREE.SphereGeometry(0.092, 14, 12));
  const bigSpecGeo = track(new THREE.SphereGeometry(0.032, 8, 8));
  const tinySpecGeo = track(new THREE.SphereGeometry(0.015, 6, 6));

  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.25, 0.11, 0.53);
    headGroup.add(eye);

    const spec1 = new THREE.Mesh(bigSpecGeo, catchlightMat);
    spec1.position.set(side * 0.25 + 0.03, 0.145, 0.605);
    headGroup.add(spec1);

    const spec2 = new THREE.Mesh(tinySpecGeo, catchlightMat);
    spec2.position.set(side * 0.25 - 0.028, 0.082, 0.61);
    headGroup.add(spec2);
  }

  // Soft rosy blush cheeks
  const blushGeo = track(new THREE.CircleGeometry(0.115, 16));
  const leftBlush = new THREE.Mesh(blushGeo, blushMat);
  leftBlush.position.set(-0.37, -0.05, 0.50);
  leftBlush.rotation.y = -0.52;
  headGroup.add(leftBlush);

  const rightBlush = new THREE.Mesh(blushGeo, blushMat);
  rightBlush.position.set(0.37, -0.05, 0.50);
  rightBlush.rotation.y = 0.52;
  headGroup.add(rightBlush);

  // Tiny dainty rose-gold crown / heart tiara accent tilted on left ear
  const miniHeartGeo = track(createHeartGeometry(0.14, 10, 2));
  const miniEarHeart = new THREE.Mesh(miniHeartGeo, satinMat);
  miniEarHeart.position.set(-0.46, 0.66, 0.10);
  miniEarHeart.rotation.z = 0.36;
  headGroup.add(miniEarHeart);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftEar,
    rightEar,
    leftLeg,
    rightLeg,
    heartGroup,
    heartMaterial,
    leftBlush,
    rightBlush,
    bowGroup,
    haloRing,
    disposables,
  };
}

/**
 * Lightweight composite floating 3D mini teddy bear for drifting through the ambient 3D world.
 */
export function createMiniFloatingTeddyGroup(
  furMat: THREE.Material,
  creamMat: THREE.Material,
  eyeMat: THREE.Material,
  heartGeo: THREE.BufferGeometry,
  heartMat: THREE.Material,
  shared: {
    sphere: THREE.SphereGeometry;
  },
): THREE.Group {
  const g = new THREE.Group();

  // Body
  const body = new THREE.Mesh(shared.sphere, furMat);
  body.scale.set(0.46, 0.52, 0.42);
  g.add(body);

  // Belly patch
  const belly = new THREE.Mesh(shared.sphere, creamMat);
  belly.scale.set(0.28, 0.33, 0.16);
  belly.position.set(0, -0.03, 0.30);
  g.add(belly);

  // Head
  const head = new THREE.Mesh(shared.sphere, furMat);
  head.scale.set(0.45, 0.41, 0.41);
  head.position.set(0, 0.66, 0);
  g.add(head);

  // Ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(shared.sphere, furMat);
    ear.scale.set(0.16, 0.16, 0.09);
    ear.position.set(s * 0.34, 0.96, 0);
    g.add(ear);

    const inner = new THREE.Mesh(shared.sphere, creamMat);
    inner.scale.set(0.09, 0.09, 0.05);
    inner.position.set(s * 0.34, 0.96, 0.06);
    g.add(inner);

    // Eyes
    const eye = new THREE.Mesh(shared.sphere, eyeMat);
    eye.scale.setScalar(0.052);
    eye.position.set(s * 0.16, 0.72, 0.36);
    g.add(eye);

    // Arms hugging heart
    const arm = new THREE.Mesh(shared.sphere, furMat);
    arm.scale.set(0.16, 0.24, 0.18);
    arm.position.set(s * 0.36, 0.14, 0.24);
    arm.rotation.z = s * 0.5;
    arm.rotation.x = 0.6;
    g.add(arm);

    // Sitting legs
    const leg = new THREE.Mesh(shared.sphere, furMat);
    leg.scale.set(0.18, 0.18, 0.26);
    leg.position.set(s * 0.28, -0.38, 0.22);
    g.add(leg);
  }

  // Snout
  const snout = new THREE.Mesh(shared.sphere, creamMat);
  snout.scale.set(0.17, 0.13, 0.12);
  snout.position.set(0, 0.59, 0.35);
  g.add(snout);

  // Held tiny heart
  const heart = new THREE.Mesh(heartGeo, heartMat);
  heart.scale.setScalar(0.46);
  heart.position.set(0, 0.06, 0.48);
  g.add(heart);

  return g;
}
