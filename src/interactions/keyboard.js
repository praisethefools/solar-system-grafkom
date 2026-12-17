import { CELESTIAL_BODIES } from '../data/planetsData.js';

export function setupKeyboard(api) {
  const keyToBodyId = new Map(CELESTIAL_BODIES.map((body) => [body.key, body.id]));

  function handleKeyDown(event) {
    const target = event.target;
    const isRangeOrInput =
      target instanceof HTMLElement &&
      (target.matches('input, textarea, select') || target.isContentEditable);

    if (event.key === 'Escape') {
      if (api.isHelpOpen()) {
        api.closeHelp();
      } else if (api.isPopoverOpen && api.isPopoverOpen()) {
        api.closePopover();
      } else {
        api.deselectObject();
      }
      return;
    }

    // Do not hijack keys while adjusting sliders, and ignore shortcuts inside Help modal.
    if (isRangeOrInput || api.isHelpOpen()) {
      return;
    }

    if (event.code === 'Space') {
      // Avoid double-toggling when a native button already handles Space.
      if (target instanceof HTMLElement && target.matches('button, a, [role="button"]')) {
        return;
      }
      event.preventDefault();
      api.togglePlaying();
      return;
    }

    const lower = event.key.toLowerCase();

    if (keyToBodyId.has(lower)) {
      api.selectObject(keyToBodyId.get(lower));
      return;
    }

    if (lower === 'r') {
      api.resetCamera();
    } else if (lower === 't') {
      api.setCameraPreset('top');
    } else if (lower === 's') {
      api.setCameraPreset('side');
    } else if (lower === 'p') {
      api.toggleSettings();
    } else if (event.key === 'ArrowLeft') {
      api.stepObject(-1);
    } else if (event.key === 'ArrowRight') {
      api.stepObject(1);
    } else if (lower === 'o') {
      api.toggleOrbits();
    } else if (lower === 'l') {
      api.toggleLabels();
    } else if (lower === 'b') {
      api.toggleAsteroids();
    } else if (lower === 'h' || event.key === '?') {
      api.toggleHelp();
    }
  }

  window.addEventListener('keydown', handleKeyDown);

  return {
    dispose() {
      window.removeEventListener('keydown', handleKeyDown);
    },
  };
}
