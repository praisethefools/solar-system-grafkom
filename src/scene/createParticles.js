import * as THREE from 'three';
import { PARTICLE_CONFIG, SPEED_FACTOR } from '../data/planetsData.js';

function createPRNG(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createSoftSpriteTexture(stops) {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);

  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAsteroidRockTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = createPRNG(424242);

  // Neutral light rock base so per-instance mineral tints multiply cleanly.
  ctx.fillStyle = '#bab3a8';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 14;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(72, 66, 60, 0.24)' : 'rgba(232, 226, 218, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 55; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3 + rand() * 9;
    ctx.fillStyle = 'rgba(46, 42, 38, 0.34)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(240, 234, 224, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x - r * 0.14, y - r * 0.14, r * 0.9, Math.PI * 0.85, Math.PI * 1.85);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAsteroidGeometry() {
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const pos = geometry.attributes.position;
  const offsets = new Map();
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Key by quantized coordinate so shared vertices displace identically without seams.
    const key = `${Math.round(v.x * 1000)},${Math.round(v.y * 1000)},${Math.round(v.z * 1000)}`;
    let scale = offsets.get(key);
    if (scale === undefined) {
      const h = Math.sin(v.x * 12.9898 + v.y * 78.233 + v.z * 37.719) * 43758.5453;
      const frac = h - Math.floor(h);
      scale = 0.72 + frac * 0.44;
      offsets.set(key, scale);
    }
    v.multiplyScalar(scale);
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function createStarfield() {
  const { starCount, starMinRadius, starMaxRadius } = PARTICLE_CONFIG;
  const rand = createPRNG(1337);
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#cfe2ff'),
    new THREE.Color('#ffe9c4'),
  ];

  for (let i = 0; i < starCount; i++) {
    const r = starMinRadius + rand() * (starMaxRadius - starMinRadius);
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    const tint = palette[i % palette.length];
    const brightness = 0.55 + rand() * 0.45;
    colors[i * 3] = tint.r * brightness;
    colors[i * 3 + 1] = tint.g * brightness;
    colors[i * 3 + 2] = tint.b * brightness;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const starSprite = createSoftSpriteTexture([
    [0.0, 'rgba(255, 255, 255, 1.0)'],
    [0.35, 'rgba(255, 255, 255, 0.7)'],
    [0.7, 'rgba(255, 255, 255, 0.14)'],
    [1.0, 'rgba(255, 255, 255, 0.0)'],
  ]);

  const material = new THREE.PointsMaterial({
    size: 1.8,
    map: starSprite,
    alphaTest: 0.02,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'Starfield';
  return points;
}

function createAsteroidBelt() {
  const { asteroidCount, asteroidMinRadius, asteroidMaxRadius } = PARTICLE_CONFIG;
  const rand = createPRNG(90210);
  const beltGroup = new THREE.Group();
  beltGroup.name = 'AsteroidBelt';

  const rockCount = Math.round(asteroidCount * 0.4);
  const dustCount = Math.max(0, asteroidCount - rockCount);
  const span = asteroidMaxRadius - asteroidMinRadius;

  // Layer 1: 3D rocky boulders rendered in 1 draw call via InstancedMesh.
  const rockGeo = createAsteroidGeometry();
  const rockTex = createAsteroidRockTexture();
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    bumpMap: rockTex,
    bumpScale: 0.05,
    roughness: 0.9,
    metalness: 0.12,
    flatShading: true,
  });

  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rocks.name = 'AsteroidRocks';

  const mineralPalette = [
    new THREE.Color('#7f7870'),
    new THREE.Color('#9c8e7f'),
    new THREE.Color('#6b645d'),
    new THREE.Color('#aa9d8e'),
    new THREE.Color('#867464'),
  ];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < rockCount; i++) {
    // Triangular distribution concentrates boulders near the middle of the belt.
    const t = (rand() + rand()) * 0.5;
    const radius = asteroidMinRadius + t * span;
    const angle = rand() * Math.PI * 2;
    const y = (rand() - 0.5) * 1.45;

    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.rotation.set(rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2);

    const baseScale = rand() < 0.08 ? 0.13 + rand() * 0.08 : 0.045 + rand() * 0.075;
    dummy.scale.set(
      baseScale * (0.75 + rand() * 0.55),
      baseScale * (0.65 + rand() * 0.5),
      baseScale * (0.75 + rand() * 0.55)
    );
    dummy.updateMatrix();

    rocks.setMatrixAt(i, dummy.matrix);
    rocks.setColorAt(i, mineralPalette[i % mineralPalette.length]);
  }

  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  rocks.frustumCulled = false;
  beltGroup.add(rocks);

  // Layer 2: Soft micro-dust particles with circular radial sprite (no square quads).
  const dustPositions = new Float32Array(dustCount * 3);
  const dustColors = new Float32Array(dustCount * 3);

  for (let i = 0; i < dustCount; i++) {
    const radius = asteroidMinRadius - 0.2 + rand() * (span + 0.4);
    const angle = rand() * Math.PI * 2;
    const y = (rand() - 0.5) * 1.65;

    dustPositions[i * 3] = Math.cos(angle) * radius;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = Math.sin(angle) * radius;

    const shade = 0.52 + rand() * 0.34;
    dustColors[i * 3] = shade;
    dustColors[i * 3 + 1] = shade * 0.94;
    dustColors[i * 3 + 2] = shade * 0.86;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));

  const dustSprite = createSoftSpriteTexture([
    [0.0, 'rgba(255, 255, 255, 0.9)'],
    [0.45, 'rgba(255, 255, 255, 0.35)'],
    [1.0, 'rgba(255, 255, 255, 0.0)'],
  ]);

  const dustMat = new THREE.PointsMaterial({
    size: 0.16,
    map: dustSprite,
    alphaTest: 0.01,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });

  const dust = new THREE.Points(dustGeo, dustMat);
  dust.name = 'AsteroidDust';
  beltGroup.add(dust);

  return beltGroup;
}

export function createParticles(scene, loadingManager) {
  const starfield = createStarfield();
  const asteroidBelt = createAsteroidBelt();

  const skyGeo = new THREE.SphereGeometry(420, 48, 32);
  const skyMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.BackSide,
    depthWrite: false,
    transparent: true,
    opacity: 0.75,
  });
  const milkyWayDome = new THREE.Mesh(skyGeo, skyMat);
  milkyWayDome.name = 'MilkyWayDome';
  milkyWayDome.visible = false;

  const loader = new THREE.TextureLoader(loadingManager);
  loader.load(
    `${import.meta.env.BASE_URL}textures/stars_milky_way.jpg`,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      skyMat.map = tex;
      skyMat.needsUpdate = true;
      milkyWayDome.visible = true;
    },
    undefined,
    () => {
      milkyWayDome.visible = false;
    }
  );

  scene.add(milkyWayDome);
  scene.add(starfield);
  scene.add(asteroidBelt);

  return {
    starfield,
    asteroidBelt,
    update(dt) {
      asteroidBelt.rotation.y += PARTICLE_CONFIG.asteroidSpeed * SPEED_FACTOR * dt;
    },
    setAsteroidsVisible(visible) {
      asteroidBelt.visible = visible;
    },
  };
}
