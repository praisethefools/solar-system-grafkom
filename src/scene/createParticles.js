import * as THREE from 'three';
import { PARTICLE_CONFIG, SPEED_FACTOR } from '../data/planetsData.js';

function createStarfield() {
  const { starCount, starMinRadius, starMaxRadius } = PARTICLE_CONFIG;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#cfe2ff'),
    new THREE.Color('#ffe9c4'),
  ];

  for (let i = 0; i < starCount; i++) {
    const r = starMinRadius + Math.random() * (starMaxRadius - starMinRadius);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    const tint = palette[i % palette.length];
    const brightness = 0.55 + Math.random() * 0.45;
    colors[i * 3] = tint.r * brightness;
    colors[i * 3 + 1] = tint.g * brightness;
    colors[i * 3 + 2] = tint.b * brightness;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 1.35,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'Starfield';
  return points;
}

function createAsteroidBelt() {
  const { asteroidCount, asteroidMinRadius, asteroidMaxRadius } = PARTICLE_CONFIG;
  const positions = new Float32Array(asteroidCount * 3);
  const colors = new Float32Array(asteroidCount * 3);

  for (let i = 0; i < asteroidCount; i++) {
    const radius = asteroidMinRadius + Math.random() * (asteroidMaxRadius - asteroidMinRadius);
    const angle = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 1.6;

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * radius;

    const shade = 0.48 + Math.random() * 0.34;
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * 0.95;
    colors[i * 3 + 2] = shade * 0.88;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 0.22,
    sizeAttenuation: true,
    vertexColors: true,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'AsteroidBelt';
  return points;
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
