import * as THREE from 'three';

export function createLights(scene) {
  // decay = 0 ensures outer planets like Jupiter and Saturn stay lit across visual distances.
  const pointLight = new THREE.PointLight(0xfff3d6, 2.5, 0, 0);
  pointLight.position.set(0, 0, 0);
  pointLight.castShadow = false;
  scene.add(pointLight);

  const ambientLight = new THREE.AmbientLight(0x28324a, 0.45);
  scene.add(ambientLight);

  return {
    pointLight,
    ambientLight,
    setSunIntensity(value) {
      pointLight.intensity = value;
    },
    setAmbientIntensity(value) {
      ambientLight.intensity = value;
    },
  };
}
