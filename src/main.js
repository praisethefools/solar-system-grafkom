import * as THREE from 'three';
import './style.css';
import { SCALE_LIMITS } from './data/planetsData.js';
import { createScene, INITIAL_CAMERA_TARGET } from './scene/createScene.js';
import { createLights } from './scene/createLights.js';
import { createParticles } from './scene/createParticles.js';
import { createSolarSystem } from './scene/createSolarSystem.js';
import { setupRaycaster } from './interactions/raycaster.js';
import { setupKeyboard } from './interactions/keyboard.js';
import { initUI } from './interactions/uiController.js';

const state = {
  playing: true,
  timeScale: 1,
  planetScale: SCALE_LIMITS.default,
  sunIntensity: 2.5,
  ambient: 0.45,
  showOrbits: true,
  showLabels: true,
  showAsteroids: true,
  selectedId: null,
  followMode: false,
};

function bootstrap() {
  const viewport = document.getElementById('viewport');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    state.playing = false;
  }

  let sceneContext;
  try {
    sceneContext = createScene(viewport);
  } catch (err) {
    const uiFallback = initUI(state, {});
    uiFallback.showError(
      'WebGL tidak dapat diinisialisasi pada browser ini. Pastikan akselerasi grafis aktif lalu muat ulang halaman.'
    );
    return;
  }

  const { scene, camera, renderer, labelRenderer, controls, getPresetPosition, onResize } =
    sceneContext;
  const lights = createLights(scene);
  const loadingManager = new THREE.LoadingManager();
  const particles = createParticles(scene, loadingManager);
  const solarSystem = createSolarSystem(scene, loadingManager);

  const worldPos = new THREE.Vector3();
  const desiredCameraPos = new THREE.Vector3();
  const offsetDir = new THREE.Vector3();
  const presetTargetPos = new THREE.Vector3().copy(getPresetPosition('overview'));
  let currentScale = state.planetScale;
  let cameraTransitioning = false;
  let presetTransitioning = false;
  let activePreset = 'overview';

  const ui = initUI(state, {
    selectObject,
    deselectObject,
    resetCamera,
    setCameraPreset,
    stepObject,
    togglePlaying,
    setSunIntensity: lights.setSunIntensity,
    setAmbientIntensity: lights.setAmbientIntensity,
    setOrbitsVisible(visible) {
      state.showOrbits = visible;
      solarSystem.setOrbitsVisible(visible);
    },
    setLabelsVisible(visible) {
      state.showLabels = visible;
      solarSystem.setLabelsVisible(visible);
    },
    setAsteroidsVisible(visible) {
      state.showAsteroids = visible;
      particles.setAsteroidsVisible(visible);
    },
  });

  // Cancel scripted camera flights if the user manually grabs OrbitControls.
  controls.addEventListener('start', () => {
    cameraTransitioning = false;
    presetTransitioning = false;
    activePreset = null;
    ui.syncPresetButtons(null);
  });

  onResize(() => {
    if (!state.followMode && activePreset) {
      const nextPos = getPresetPosition(activePreset);
      presetTargetPos.copy(nextPos);
      camera.position.copy(nextPos);
      controls.target.copy(INITIAL_CAMERA_TARGET);
      controls.update();
    }
  });

  loadingManager.onLoad = () => ui.hideLoading();
  loadingManager.onError = () => ui.hideLoading();
  requestAnimationFrame(() => ui.hideLoading());

  function selectObject(id) {
    const entry = solarSystem.objects.get(id);
    if (!entry) return;

    state.selectedId = id;
    state.followMode = true;
    cameraTransitioning = true;
    presetTransitioning = false;
    activePreset = null;

    solarSystem.setSelectedId(id);
    ui.syncSelection(entry);
    ui.syncPresetButtons(null);
  }

  function stepObject(direction) {
    const ids = Array.from(solarSystem.objects.keys());
    if (ids.length === 0) return;
    const currentIndex = state.selectedId ? ids.indexOf(state.selectedId) : -1;
    const nextIndex =
      currentIndex === -1
        ? direction > 0
          ? 0
          : ids.length - 1
        : (currentIndex + direction + ids.length) % ids.length;
    selectObject(ids[nextIndex]);
  }

  function deselectObject() {
    state.selectedId = null;
    state.followMode = false;
    cameraTransitioning = false;
    solarSystem.setSelectedId(null);
    ui.syncSelection(null);
  }

  function setCameraPreset(presetName) {
    state.selectedId = null;
    state.followMode = false;
    cameraTransitioning = false;
    presetTransitioning = true;
    activePreset = presetName === 'top' || presetName === 'side' ? presetName : 'overview';
    presetTargetPos.copy(getPresetPosition(activePreset));

    solarSystem.setSelectedId(null);
    ui.syncSelection(null);
    ui.syncPresetButtons(activePreset);
  }

  function resetCamera() {
    setCameraPreset('overview');
  }

  function togglePlaying() {
    state.playing = !state.playing;
    ui.syncPlayButton();
  }

  setupRaycaster({
    domElement: renderer.domElement,
    camera,
    hitSpheres: solarSystem.hitSpheres,
    onSelect: selectObject,
    onHover(hoveredId) {
      solarSystem.setHoveredId(hoveredId);
    },
  });

  setupKeyboard({
    selectObject,
    deselectObject,
    resetCamera,
    setCameraPreset,
    stepObject,
    togglePlaying,
    toggleSettings() {
      if (ui.isSettingsOpen()) ui.closeSettings();
      else ui.openSettings();
    },
    toggleOrbits() {
      state.showOrbits = !state.showOrbits;
      solarSystem.setOrbitsVisible(state.showOrbits);
      ui.syncToggles();
    },
    toggleLabels() {
      state.showLabels = !state.showLabels;
      solarSystem.setLabelsVisible(state.showLabels);
      ui.syncToggles();
    },
    toggleAsteroids() {
      state.showAsteroids = !state.showAsteroids;
      particles.setAsteroidsVisible(state.showAsteroids);
      ui.syncToggles();
    },
    toggleHelp() {
      if (ui.isHelpOpen()) ui.closeHelp();
      else ui.openHelp();
    },
    isHelpOpen: ui.isHelpOpen,
    closeHelp: ui.closeHelp,
    isPopoverOpen: ui.isSettingsOpen,
    closePopover: ui.closeSettings,
  });

  const clock = new THREE.Clock();
  let shaderTime = 0;
  let telemetryAccum = 0;
  let fpsAccum = 0;
  let fpsFrames = 0;

  function animate() {
    requestAnimationFrame(animate);

    // Clamp delta to 50ms to avoid orbital jumps after switching browser tabs.
    const delta = Math.min(clock.getDelta(), 0.05);
    const dt = state.playing ? delta * state.timeScale : 0;
    shaderTime += delta;

    solarSystem.update(dt, shaderTime);
    particles.update(dt);

    if (Math.abs(currentScale - state.planetScale) > 0.0005) {
      const scaleAlpha = 1 - Math.exp(-8 * delta);
      currentScale = THREE.MathUtils.lerp(currentScale, state.planetScale, scaleAlpha);
      solarSystem.setScale(currentScale);
    }

    if (state.followMode && state.selectedId) {
      const entry = solarSystem.objects.get(state.selectedId);
      if (entry) {
        entry.systemGroup.getWorldPosition(worldPos);

        if (cameraTransitioning) {
          const camAlpha = 1 - Math.exp(-6 * delta);
          const followDistance = Math.max(entry.data.radius * 6, 6);

          offsetDir.copy(camera.position).sub(controls.target);
          if (offsetDir.lengthSq() < 0.001) {
            offsetDir.set(0, 0.45, 1);
          }
          offsetDir.normalize();

          desiredCameraPos.copy(worldPos).addScaledVector(offsetDir, followDistance);
          controls.target.lerp(worldPos, camAlpha);
          camera.position.lerp(desiredCameraPos, camAlpha);

          if (
            controls.target.distanceTo(worldPos) < 0.08 &&
            camera.position.distanceTo(desiredCameraPos) < 0.25
          ) {
            cameraTransitioning = false;
          }
        } else {
          // Shift camera by the planet's displacement since last frame so OrbitControls stays locked.
          const moveDelta = worldPos.clone().sub(controls.target);
          camera.position.add(moveDelta);
          controls.target.copy(worldPos);
        }
      }
    } else if (presetTransitioning) {
      const resetAlpha = 1 - Math.exp(-6 * delta);
      controls.target.lerp(INITIAL_CAMERA_TARGET, resetAlpha);
      camera.position.lerp(presetTargetPos, resetAlpha);
      if (
        controls.target.distanceTo(INITIAL_CAMERA_TARGET) < 0.08 &&
        camera.position.distanceTo(presetTargetPos) < 0.2
      ) {
        controls.target.copy(INITIAL_CAMERA_TARGET);
        camera.position.copy(presetTargetPos);
        presetTransitioning = false;
      }
    }

    controls.update();
    renderer.render(scene, camera);
    solarSystem.updateLabels(
      camera,
      state.selectedId,
      state.showLabels,
      viewport.clientWidth || window.innerWidth,
      viewport.clientHeight || window.innerHeight
    );
    labelRenderer.render(scene, camera);

    telemetryAccum += delta;
    if (telemetryAccum >= 0.1) {
      telemetryAccum = 0;
      if (state.selectedId) {
        ui.updateTelemetry(solarSystem.objects.get(state.selectedId));
      }
    }

    fpsAccum += delta;
    fpsFrames += 1;
    if (fpsAccum >= 0.5) {
      ui.setFPS(Math.round(fpsFrames / fpsAccum));
      fpsAccum = 0;
      fpsFrames = 0;
    }
  }

  animate();
}

bootstrap();
