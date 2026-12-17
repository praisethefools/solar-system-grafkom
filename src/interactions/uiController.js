import { CELESTIAL_BODIES } from '../data/planetsData.js';
import { createProceduralTexture } from '../utils/textureGenerator.js';

function renderSphereThumbnail(sourceImage, { isStar = false, lonOffset = 0.16, size = 64 } = {}) {
  const sampleW = 256;
  const sampleH = 128;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = sampleW;
  srcCanvas.height = sampleH;
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  srcCtx.drawImage(sourceImage, 0, 0, sampleW, sampleH);
  const srcData = srcCtx.getImageData(0, 0, sampleW, sampleH).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = size;
  outCanvas.height = size;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(size, size);
  const dst = outImg.data;

  // Light from upper-left front for crisp 3D globe shading on tiny HUD icons.
  const lx = -0.45;
  const ly = 0.45;
  const lz = 0.77;

  for (let py = 0; py < size; py++) {
    const ny = ((py + 0.5) / size) * 2 - 1;
    for (let px = 0; px < size; px++) {
      const nx = ((px + 0.5) / size) * 2 - 1;
      const r2 = nx * nx + ny * ny;
      const idx = (py * size + px) * 4;

      if (r2 > 1) {
        dst[idx + 3] = 0;
        continue;
      }

      const nz = Math.sqrt(1 - r2);
      let u = 0.5 + Math.atan2(nx, nz) / (Math.PI * 2) + lonOffset;
      u = u - Math.floor(u);
      const v = 0.5 - Math.asin(Math.max(-1, Math.min(1, -ny))) / Math.PI;

      const sx = Math.min(sampleW - 1, Math.max(0, Math.floor(u * sampleW)));
      const sy = Math.min(sampleH - 1, Math.max(0, Math.floor(v * sampleH)));
      const sIdx = (sy * sampleW + sx) * 4;

      const diff = Math.max(0, nx * lx + -ny * ly + nz * lz);
      const shade = isStar ? 0.92 + 0.16 * nz : 0.28 + 0.85 * diff;
      const edgeAlpha = r2 > 0.92 ? (1 - r2) / 0.08 : 1;

      dst[idx] = Math.min(255, Math.round(srcData[sIdx] * shade));
      dst[idx + 1] = Math.min(255, Math.round(srcData[sIdx + 1] * shade));
      dst[idx + 2] = Math.min(255, Math.round(srcData[sIdx + 2] * shade));
      dst[idx + 3] = Math.round(255 * Math.max(0, Math.min(1, edgeAlpha)));
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return outCanvas.toDataURL('image/png');
}

function loadBodyThumbnail(body, onThumb) {
  const isStar = body.type === 'star';
  const lonOffset = body.id === 'earth' ? 0.22 : body.id === 'jupiter' ? 0.12 : 0.0;

  if (!body.texture) {
    const tex = createProceduralTexture(body.id, body.fallbackColor);
    onThumb(renderSphereThumbnail(tex.image, { isStar, lonOffset }));
    return;
  }

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    onThumb(renderSphereThumbnail(img, { isStar, lonOffset }));
  };
  img.onerror = () => {
    const fallbackTex = createProceduralTexture(body.id, body.fallbackColor);
    onThumb(renderSphereThumbnail(fallbackTex.image, { isStar, lonOffset }));
  };
  img.src = `${import.meta.env.BASE_URL}textures/${body.texture}`;
}

function normalizeDeg(rad) {
  const deg = ((rad * 180) / Math.PI) % 360;
  return (deg < 0 ? deg + 360 : deg).toFixed(1);
}

function updateRangeFill(input) {
  const min = parseFloat(input.min);
  const max = parseFloat(input.max);
  const val = parseFloat(input.value);
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  input.style.setProperty('--fill', `${pct}%`);
}

function formatOrbitSub(body) {
  if (body.orbitRadius === 0) return 'Pusat tata surya';
  const dist = body.parent === 'earth' ? `${body.orbitRadius.toFixed(1)} u` : `${body.orbitRadius} u`;
  if (!body.orbitalPeriodDays) return dist;
  const days = Number.isInteger(body.orbitalPeriodDays)
    ? body.orbitalPeriodDays
    : Math.round(body.orbitalPeriodDays);
  return `${dist} · ${days} hari`;
}

function attachSwipeToClose(panel, onClose) {
  let startY = 0;
  let tracking = false;

  panel.addEventListener('pointerdown', (event) => {
    if (window.innerWidth >= 640) return;
    if (panel.scrollTop > 0) return;
    if (event.target instanceof HTMLElement && event.target.closest('input, button, label')) {
      return;
    }
    startY = event.clientY;
    tracking = true;
  });

  panel.addEventListener('pointerup', (event) => {
    if (!tracking) return;
    tracking = false;
    if (event.clientY - startY > 56) {
      onClose();
    }
  });
}

export function initUI(state, api) {
  const objectPanel = document.getElementById('object-panel');
  const quickSelectNav = document.getElementById('quick-select');
  const fpsReadout = document.getElementById('fps-readout');
  const statusChip = document.getElementById('status-chip');
  const loadingBanner = document.getElementById('loading-banner');
  const errorBanner = document.getElementById('error-banner');
  const errorMessage = document.getElementById('error-message');

  const viewButtons = Array.from(document.querySelectorAll('.view-btn[data-preset]'));

  const infoCard = document.getElementById('info-card');
  const infoSwatch = document.getElementById('info-swatch');
  const infoName = document.getElementById('info-name');
  const infoType = document.getElementById('info-type');
  const infoMetrics = document.getElementById('info-metrics');
  const infoTelemetry = document.getElementById('info-telemetry');
  const infoFacts = document.getElementById('info-facts');
  const infoResetBtn = document.getElementById('info-reset-btn');
  const infoCloseBtn = document.getElementById('info-close-btn');

  const playPauseBtn = document.getElementById('play-pause-btn');
  const playPauseIcon = document.getElementById('play-pause-icon');
  const playPauseLabel = document.getElementById('play-pause-label');
  const dockResetBtn = document.getElementById('dock-reset-btn');
  const mobileResetBtn = document.getElementById('mobile-reset-btn');

  const settingsToggleBtn = document.getElementById('settings-toggle-btn');
  const settingsPopover = document.getElementById('settings-popover');
  const settingsCloseBtn = document.getElementById('settings-close-btn');

  const timeScaleInput = document.getElementById('time-scale');
  const timeScaleValue = document.getElementById('time-scale-value');
  const planetScaleInput = document.getElementById('planet-scale');
  const planetScaleValue = document.getElementById('planet-scale-value');
  const mobileScaleInput = document.getElementById('mobile-planet-scale');
  const mobileScaleValue = document.getElementById('mobile-planet-scale-value');
  const sunLightInput = document.getElementById('sun-intensity');
  const sunLightValue = document.getElementById('sun-intensity-value');
  const ambientLightInput = document.getElementById('ambient-intensity');
  const ambientLightValue = document.getElementById('ambient-intensity-value');

  const toggleOrbitsInput = document.getElementById('toggle-orbits');
  const toggleLabelsInput = document.getElementById('toggle-labels');
  const toggleAsteroidsInput = document.getElementById('toggle-asteroids');

  const helpOpenBtn = document.getElementById('help-open-btn');
  const helpModalBackdrop = document.getElementById('help-modal-backdrop');
  const helpModal = document.getElementById('help-modal');
  const helpCloseBtn = document.getElementById('help-close-btn');

  const quickButtons = new Map();
  const bodyThumbs = new Map();
  let lastFocusedBeforeModal = null;
  let activeBodyName = null;
  let activeBodyId = null;

  function updateStatusChip() {
    const speedText = `Kecepatan ${state.timeScale.toFixed(1)}x`;
    statusChip.textContent = activeBodyName ? `${speedText} · ${activeBodyName}` : speedText;
  }

  for (const body of CELESTIAL_BODIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'object-item';
    btn.title = `${body.name} (${formatOrbitSub(body)})`;
    btn.setAttribute('aria-label', `Fokus ke ${body.name} (tombol ${body.key})`);
    btn.setAttribute('aria-pressed', 'false');

    const dot = document.createElement('span');
    dot.className = `planet-dot dot-${body.id}`;
    dot.style.setProperty('--swatch-color', body.fallbackColor);
    dot.setAttribute('aria-hidden', 'true');

    loadBodyThumbnail(body, (dataUrl) => {
      bodyThumbs.set(body.id, dataUrl);
      dot.style.setProperty('--thumb-url', `url("${dataUrl}")`);
      if (activeBodyId === body.id) {
        infoSwatch.style.setProperty('--thumb-url', `url("${dataUrl}")`);
      }
    });

    const textWrap = document.createElement('span');
    textWrap.className = 'object-text';

    const nameTag = document.createElement('span');
    nameTag.className = 'object-name';
    nameTag.textContent = body.name;

    const subTag = document.createElement('span');
    subTag.className = 'object-sub';
    subTag.textContent = formatOrbitSub(body);

    textWrap.append(nameTag, subTag);

    const keyTag = document.createElement('span');
    keyTag.className = 'object-key';
    keyTag.textContent = body.key;
    keyTag.setAttribute('aria-hidden', 'true');

    btn.append(dot, textWrap, keyTag);
    btn.addEventListener('click', () => {
      if (window.innerWidth >= 640 && window.innerWidth <= 1023) {
        objectPanel.classList.add('is-expanded');
      }
      api.selectObject(body.id);
    });
    quickSelectNav.appendChild(btn);
    quickButtons.set(body.id, btn);
  }

  document.addEventListener('pointerdown', (event) => {
    if (
      objectPanel.classList.contains('is-expanded') &&
      !objectPanel.contains(event.target)
    ) {
      objectPanel.classList.remove('is-expanded');
    }
    if (
      !settingsPopover.hidden &&
      !settingsPopover.contains(event.target) &&
      !settingsToggleBtn.contains(event.target)
    ) {
      closeSettings();
    }
  });

  for (const btn of viewButtons) {
    btn.addEventListener('click', () => {
      api.setCameraPreset(btn.dataset.preset);
      if (window.innerWidth < 640) closeSettings();
    });
  }

  playPauseBtn.addEventListener('click', () => api.togglePlaying());
  dockResetBtn.addEventListener('click', () => api.resetCamera());
  mobileResetBtn.addEventListener('click', () => {
    api.resetCamera();
    closeSettings();
  });
  infoResetBtn.addEventListener('click', () => api.resetCamera());
  infoCloseBtn.addEventListener('click', () => api.deselectObject());

  attachSwipeToClose(infoCard, () => api.deselectObject());
  attachSwipeToClose(settingsPopover, () => closeSettings());

  const rangeInputs = [
    timeScaleInput,
    planetScaleInput,
    mobileScaleInput,
    sunLightInput,
    ambientLightInput,
  ];
  rangeInputs.forEach(updateRangeFill);

  timeScaleInput.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    state.timeScale = val;
    timeScaleValue.textContent = `${val.toFixed(1)}x`;
    updateRangeFill(e.target);
    updateStatusChip();
  });

  function applyScaleValue(val) {
    state.planetScale = val;
    planetScaleInput.value = String(val);
    mobileScaleInput.value = String(val);
    planetScaleValue.textContent = `${val.toFixed(2)}x`;
    mobileScaleValue.textContent = `${val.toFixed(2)}x`;
    updateRangeFill(planetScaleInput);
    updateRangeFill(mobileScaleInput);
  }

  planetScaleInput.addEventListener('input', (e) => applyScaleValue(parseFloat(e.target.value)));
  mobileScaleInput.addEventListener('input', (e) => applyScaleValue(parseFloat(e.target.value)));

  sunLightInput.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    state.sunIntensity = val;
    sunLightValue.textContent = val.toFixed(1);
    updateRangeFill(e.target);
    api.setSunIntensity(val);
  });

  ambientLightInput.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    state.ambient = val;
    ambientLightValue.textContent = val.toFixed(2);
    updateRangeFill(e.target);
    api.setAmbientIntensity(val);
  });

  toggleOrbitsInput.addEventListener('change', (e) => api.setOrbitsVisible(e.target.checked));
  toggleLabelsInput.addEventListener('change', (e) => api.setLabelsVisible(e.target.checked));
  toggleAsteroidsInput.addEventListener('change', (e) => api.setAsteroidsVisible(e.target.checked));

  function openSettings() {
    if (window.innerWidth < 640 && infoCard.classList.contains('is-open')) {
      api.deselectObject();
    }
    settingsPopover.hidden = false;
    settingsToggleBtn.classList.add('is-active');
    settingsToggleBtn.setAttribute('aria-expanded', 'true');
  }

  function closeSettings() {
    settingsPopover.hidden = true;
    settingsToggleBtn.classList.remove('is-active');
    settingsToggleBtn.setAttribute('aria-expanded', 'false');
  }

  function isSettingsOpen() {
    return !settingsPopover.hidden;
  }

  settingsToggleBtn.addEventListener('click', () => {
    if (isSettingsOpen()) closeSettings();
    else openSettings();
  });
  settingsCloseBtn.addEventListener('click', closeSettings);

  function openHelp() {
    closeSettings();
    lastFocusedBeforeModal = document.activeElement;
    helpModalBackdrop.hidden = false;
    helpOpenBtn.setAttribute('aria-expanded', 'true');
    helpCloseBtn.focus();
  }

  function closeHelp() {
    helpModalBackdrop.hidden = true;
    helpOpenBtn.setAttribute('aria-expanded', 'false');
    if (lastFocusedBeforeModal instanceof HTMLElement) {
      lastFocusedBeforeModal.focus();
    }
  }

  function isHelpOpen() {
    return !helpModalBackdrop.hidden;
  }

  helpOpenBtn.addEventListener('click', openHelp);
  helpCloseBtn.addEventListener('click', closeHelp);

  helpModalBackdrop.addEventListener('click', (event) => {
    if (event.target === helpModalBackdrop) {
      closeHelp();
    }
  });

  helpModal.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusables = helpModal.querySelectorAll(
      'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  function syncPlayButton() {
    const playing = state.playing;
    playPauseBtn.setAttribute('aria-pressed', String(!playing));
    playPauseBtn.setAttribute('aria-label', playing ? 'Jeda simulasi' : 'Putar simulasi');
    playPauseLabel.textContent = playing ? 'Jeda' : 'Putar';
    playPauseIcon.innerHTML = playing
      ? '<rect x="5" y="4" width="4" height="16" rx="1"></rect><rect x="15" y="4" width="4" height="16" rx="1"></rect>'
      : '<polygon points="6,4 20,12 6,20"></polygon>';
  }

  function syncPresetButtons(activePreset) {
    for (const btn of viewButtons) {
      const isActive = btn.dataset.preset === activePreset;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    }
  }

  function syncToggles() {
    toggleOrbitsInput.checked = state.showOrbits;
    toggleLabelsInput.checked = state.showLabels;
    toggleAsteroidsInput.checked = state.showAsteroids;
  }

  function syncSelection(entry) {
    for (const [id, btn] of quickButtons.entries()) {
      const active = entry && entry.data.id === id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(Boolean(active)));
    }

    if (!entry) {
      activeBodyId = null;
      activeBodyName = null;
      updateStatusChip();
      infoCard.classList.remove('is-open');
      infoCard.setAttribute('aria-hidden', 'true');
      return;
    }

    if (window.innerWidth < 640 && isSettingsOpen()) {
      closeSettings();
    }

    const { data } = entry;
    activeBodyId = data.id;
    activeBodyName = data.name;
    updateStatusChip();

    infoSwatch.className = `planet-dot planet-dot-lg dot-${data.id}`;
    infoSwatch.style.setProperty('--swatch-color', data.fallbackColor);
    const thumbUrl = bodyThumbs.get(data.id);
    infoSwatch.style.setProperty('--thumb-url', thumbUrl ? `url("${thumbUrl}")` : 'none');
    infoName.textContent = data.name;
    infoType.textContent = data.typeLabel;

    const orbitLabel =
      data.orbitRadius > 0
        ? data.parent === 'earth'
          ? `${data.orbitRadius.toFixed(1)} u dari Bumi`
          : `${data.orbitRadius} u`
        : 'Pusat tata surya';
    const periodLabel = data.orbitalPeriodDays ? `${data.orbitalPeriodDays} hari` : 'Tidak mengorbit';

    infoMetrics.innerHTML = `
      <div><dt>Radius</dt><dd>${data.radius} u</dd></div>
      <div><dt>Jarak</dt><dd>${orbitLabel}</dd></div>
      <div><dt>Periode</dt><dd>${periodLabel}</dd></div>
      <div><dt>Tilt</dt><dd>${data.tilt}°</dd></div>
    `;

    infoFacts.innerHTML = '';
    for (const fact of data.facts) {
      const li = document.createElement('li');
      li.textContent = fact;
      infoFacts.appendChild(li);
    }

    updateTelemetry(entry);
    infoCard.classList.add('is-open');
    infoCard.setAttribute('aria-hidden', 'false');
  }

  function updateTelemetry(entry) {
    if (!entry) return;
    const { data, orbitAngle, rotationAngle } = entry;
    const rotDeg = normalizeDeg(rotationAngle);

    if (data.type === 'star') {
      infoTelemetry.innerHTML = `
        <div><dt>Orbit</dt><dd>0.0°</dd></div>
        <div><dt>Rotasi</dt><dd>${rotDeg}°</dd></div>
        <div><dt>Cahaya</dt><dd>${state.sunIntensity.toFixed(1)}</dd></div>
      `;
    } else {
      const orbitDeg = normalizeDeg(orbitAngle);
      infoTelemetry.innerHTML = `
        <div><dt>Orbit</dt><dd>${orbitDeg}°</dd></div>
        <div><dt>Rotasi</dt><dd>${rotDeg}°</dd></div>
        <div><dt>Skala</dt><dd>${state.planetScale.toFixed(2)}x</dd></div>
      `;
    }
  }

  function setFPS(fps) {
    fpsReadout.textContent = `FPS ${fps}`;
  }

  function hideLoading() {
    loadingBanner.hidden = true;
  }

  function showError(message) {
    loadingBanner.hidden = true;
    errorMessage.textContent = message;
    errorBanner.hidden = false;
  }

  syncPlayButton();
  syncToggles();
  updateStatusChip();

  return {
    openHelp,
    closeHelp,
    isHelpOpen,
    openSettings,
    closeSettings,
    isSettingsOpen,
    syncPlayButton,
    syncPresetButtons,
    syncToggles,
    syncSelection,
    updateTelemetry,
    setFPS,
    hideLoading,
    showError,
  };
}
