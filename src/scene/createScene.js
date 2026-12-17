import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { CELESTIAL_BODIES } from '../data/planetsData.js';

export const INITIAL_CAMERA_TARGET = new THREE.Vector3(0, 0, 0);

const OVERVIEW_DIR = new THREE.Vector3(0, 38, 82).normalize();
const VERTICAL_FOV = 50;

function getSystemRadius() {
  let maxExtent = 0;
  for (const body of CELESTIAL_BODIES) {
    if (body.type === 'moon') continue;
    const extent = body.orbitRadius + body.radius;
    if (extent > maxExtent) maxExtent = extent;
  }
  return maxExtent * 1.1;
}

export function computeOverviewDistance(aspect, fovDeg = VERTICAL_FOV) {
  const systemRadius = getSystemRadius();
  const halfV = THREE.MathUtils.degToRad(fovDeg * 0.5);
  const baseDist = systemRadius / Math.sin(halfV);
  return aspect >= 1 ? baseDist : baseDist / Math.max(aspect, 0.35);
}

export function createScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050507');

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const aspect = width / height;

  const camera = new THREE.PerspectiveCamera(VERTICAL_FOV, aspect, 0.1, 1400);
  const overviewPos = OVERVIEW_DIR.clone().multiplyScalar(computeOverviewDistance(aspect));
  const topDownPos = new THREE.Vector3(0, computeOverviewDistance(aspect), 0.01);
  const sidePos = new THREE.Vector3(0, 12, computeOverviewDistance(aspect));

  camera.position.copy(overviewPos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(width, height);
  labelRenderer.domElement.style.position = 'absolute';
  labelRenderer.domElement.style.top = '0';
  labelRenderer.domElement.style.left = '0';
  labelRenderer.domElement.style.pointerEvents = 'none';
  container.appendChild(labelRenderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4;
  controls.maxDistance = Math.max(260, computeOverviewDistance(aspect) * 1.5);
  controls.target.copy(INITIAL_CAMERA_TARGET);

  const resizeListeners = new Set();

  function updatePresetVectors(nextAspect) {
    const dist = computeOverviewDistance(nextAspect);
    overviewPos.copy(OVERVIEW_DIR).multiplyScalar(dist);
    topDownPos.set(0, dist, 0.01);
    sidePos.set(0, 12, dist);
    controls.maxDistance = Math.max(260, dist * 1.5);
  }

  function handleResize() {
    const nextWidth = container.clientWidth || window.innerWidth;
    const nextHeight = container.clientHeight || window.innerHeight;
    const nextAspect = nextWidth / nextHeight;
    camera.aspect = nextAspect;
    camera.updateProjectionMatrix();
    renderer.setSize(nextWidth, nextHeight);
    labelRenderer.setSize(nextWidth, nextHeight);
    updatePresetVectors(nextAspect);
    for (const cb of resizeListeners) {
      cb(nextAspect);
    }
  }

  window.addEventListener('resize', handleResize);

  return {
    scene,
    camera,
    renderer,
    labelRenderer,
    controls,
    getPresetPosition(presetName) {
      if (presetName === 'top') return topDownPos;
      if (presetName === 'side') return sidePos;
      return overviewPos;
    },
    onResize(cb) {
      resizeListeners.add(cb);
    },
    dispose() {
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
    },
  };
}
