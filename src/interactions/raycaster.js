import * as THREE from 'three';

export function setupRaycaster({ domElement, camera, hitSpheres, onSelect, onHover }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let downX = 0;
  let downY = 0;
  let lastHoveredId = null;

  function updatePointer(event) {
    const rect = domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function pickBody(event) {
    updatePointer(event);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hitSpheres, false);
    return hits.length > 0 ? hits[0].object.userData.bodyId : null;
  }

  function handlePointerDown(event) {
    downX = event.clientX;
    downY = event.clientY;
    // Return keyboard focus to the scene after adjusting HUD sliders or checkboxes.
    if (document.activeElement instanceof HTMLInputElement) {
      document.activeElement.blur();
    }
  }

  function handlePointerUp(event) {
    const moved = Math.hypot(event.clientX - downX, event.clientY - downY);
    // Ignore pointer releases after camera orbit drags (> 5px movement).
    if (moved > 5) return;

    const hitId = pickBody(event);
    if (hitId) {
      onSelect(hitId);
    }
  }

  function handlePointerMove(event) {
    const hitId = pickBody(event);
    if (hitId !== lastHoveredId) {
      lastHoveredId = hitId;
      domElement.style.cursor = hitId ? 'pointer' : 'grab';
      onHover(hitId);
    }
  }

  function handlePointerLeave() {
    if (lastHoveredId !== null) {
      lastHoveredId = null;
      domElement.style.cursor = 'grab';
      onHover(null);
    }
  }

  domElement.style.cursor = 'grab';
  domElement.addEventListener('pointerdown', handlePointerDown);
  domElement.addEventListener('pointerup', handlePointerUp);
  domElement.addEventListener('pointermove', handlePointerMove);
  domElement.addEventListener('pointerleave', handlePointerLeave);

  return {
    dispose() {
      domElement.removeEventListener('pointerdown', handlePointerDown);
      domElement.removeEventListener('pointerup', handlePointerUp);
      domElement.removeEventListener('pointermove', handlePointerMove);
      domElement.removeEventListener('pointerleave', handlePointerLeave);
    },
  };
}
