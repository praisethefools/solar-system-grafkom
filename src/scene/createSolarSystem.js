import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { CELESTIAL_BODIES, SPEED_FACTOR } from '../data/planetsData.js';
import {
  createSunMaterial,
  createSunGlowMaterial,
  createAtmosphereMaterial,
} from '../shaders/sunShader.js';
import { loadBodyTexture, loadOptionalTexture } from '../utils/textureGenerator.js';

function createOrbitLine(radius, opacity = 0.42) {
  const segments = 128;
  const points = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(theta) * radius, 0, Math.sin(theta) * radius));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: 0x5c606d,
    transparent: true,
    opacity,
  });
  return new THREE.LineLoop(geometry, material);
}

function createBodyLabel(data) {
  const el = document.createElement('div');
  el.className = 'planet-label';
  el.textContent = data.name;
  el.dataset.bodyId = data.id;

  const label = new CSS2DObject(el);
  label.position.set(0, data.radius * 1.45 + 0.55, 0);
  return { label, element: el };
}

function createRadialRingGeometry(innerRadius, outerRadius) {
  const geometry = new THREE.RingGeometry(innerRadius, outerRadius, 128);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const v = new THREE.Vector3();

  // Default RingGeometry uses planar UVs; remap radially for concentric ring textures.
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    uv.setXY(i, (v.length() - innerRadius) / (outerRadius - innerRadius), 0.5);
  }
  uv.needsUpdate = true;
  return geometry;
}

export function createSolarSystem(scene, loadingManager) {
  const objects = new Map();
  const orbitLines = [];
  const labels = [];
  const hitSpheres = [];

  const planetsRoot = new THREE.Group();
  planetsRoot.name = 'PlanetsRoot';
  scene.add(planetsRoot);

  let sunMaterial = null;

  // Build star and primary planets first so parent groups exist for moons.
  const orderedBodies = [
    ...CELESTIAL_BODIES.filter((b) => b.type !== 'moon'),
    ...CELESTIAL_BODIES.filter((b) => b.type === 'moon'),
  ];

  for (const data of orderedBodies) {
    if (data.type === 'star') {
      const sunGroup = new THREE.Group();
      sunGroup.name = 'SunGroup';

      sunMaterial = createSunMaterial();
      loadBodyTexture(data.texture, data.id, data.fallbackColor, loadingManager, (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        sunMaterial.uniforms.uSunMap.value = tex;
        sunMaterial.uniforms.uHasMap.value = 1;
      });
      const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(data.radius, 64, 48), sunMaterial);
      sunMesh.castShadow = false;
      sunGroup.add(sunMesh);

      const glowMesh = new THREE.Mesh(
        new THREE.SphereGeometry(data.radius * 1.25, 48, 36),
        createSunGlowMaterial()
      );
      sunGroup.add(glowMesh);

      const hitSphere = new THREE.Mesh(
        new THREE.SphereGeometry(data.radius * 1.2, 20, 16),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitSphere.userData.bodyId = data.id;
      sunGroup.add(hitSphere);
      hitSpheres.push(hitSphere);

      const { label, element } = createBodyLabel(data);
      sunGroup.add(label);
      labels.push({ id: data.id, label, element });

      scene.add(sunGroup);

      objects.set(data.id, {
        data,
        systemGroup: sunGroup,
        planetMesh: sunMesh,
        hitSphere,
        labelElement: element,
        orbitAngle: 0,
        rotationAngle: 0,
      });
      continue;
    }

    const parentEntry = data.parent ? objects.get(data.parent) : null;
    const containerRoot = parentEntry ? parentEntry.systemGroup : planetsRoot;

    const orbitGroup = new THREE.Group();
    orbitGroup.name = `${data.name}OrbitGroup`;
    containerRoot.add(orbitGroup);

    const orbitLine = createOrbitLine(data.orbitRadius, data.type === 'moon' ? 0.3 : 0.42);
    orbitGroup.add(orbitLine);
    orbitLines.push(orbitLine);

    const systemGroup = new THREE.Group();
    systemGroup.name = `${data.name}SystemGroup`;
    systemGroup.position.set(
      Math.cos(data.startAngle) * data.orbitRadius,
      0,
      Math.sin(data.startAngle) * data.orbitRadius
    );
    orbitGroup.add(systemGroup);

    const hitRadius = Math.max(data.radius * 1.6, 0.9);
    const hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(hitRadius, 16, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitSphere.userData.bodyId = data.id;
    systemGroup.add(hitSphere);
    hitSpheres.push(hitSphere);

    const tiltGroup = new THREE.Group();
    tiltGroup.name = `${data.name}TiltGroup`;
    tiltGroup.rotation.z = THREE.MathUtils.degToRad(data.tilt);
    systemGroup.add(tiltGroup);

    const isEarth = data.id === 'earth';
    const earthShaderUniforms = {
      uNightMap: { value: null },
      uHasNightMap: { value: 0 },
    };

    const planetMaterial = isEarth
      ? new THREE.MeshPhongMaterial({
          specular: new THREE.Color(0x6688aa),
          shininess: 22,
          normalScale: new THREE.Vector2(0.85, 0.85),
        })
      : new THREE.MeshStandardMaterial({
          roughness: 0.75,
          metalness: 0.05,
        });

    if (isEarth) {
      // Blend city lights on the night hemisphere opposite the Sun at [0,0,0].
      planetMaterial.onBeforeCompile = (shader) => {
        shader.uniforms.uNightMap = earthShaderUniforms.uNightMap;
        shader.uniforms.uHasNightMap = earthShaderUniforms.uHasNightMap;

        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec2 vEarthUv;
            varying vec3 vEarthWorldPos;
            varying vec3 vEarthWorldNormal;`
          )
          .replace(
            '#include <worldpos_vertex>',
            `#include <worldpos_vertex>
            vEarthUv = uv;
            vEarthWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
            vEarthWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
          );

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            uniform sampler2D uNightMap;
            uniform float uHasNightMap;
            varying vec2 vEarthUv;
            varying vec3 vEarthWorldPos;
            varying vec3 vEarthWorldNormal;`
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
            vec3 toSun = normalize(-vEarthWorldPos);
            float sunFacing = dot(normalize(vEarthWorldNormal), toSun);
            float nightFactor = smoothstep(0.18, -0.22, sunFacing);
            vec3 nightSample = texture2D(uNightMap, vEarthUv).rgb;
            totalEmissiveRadiance += nightSample * nightFactor * uHasNightMap * 1.15;`
          );
      };
    }

    const initialMap = loadBodyTexture(
      data.texture,
      data.id,
      data.fallbackColor,
      loadingManager,
      (tex) => {
        planetMaterial.map = tex;
        planetMaterial.needsUpdate = true;
      }
    );
    planetMaterial.map = initialMap;

    if (data.nightTexture) {
      loadOptionalTexture(data.nightTexture, THREE.SRGBColorSpace, loadingManager, (tex) => {
        earthShaderUniforms.uNightMap.value = tex;
        earthShaderUniforms.uHasNightMap.value = 1;
      });
    }
    if (data.normalTexture) {
      loadOptionalTexture(data.normalTexture, THREE.NoColorSpace, loadingManager, (tex) => {
        planetMaterial.normalMap = tex;
        planetMaterial.needsUpdate = true;
      });
    }
    if (data.specularTexture) {
      loadOptionalTexture(data.specularTexture, THREE.NoColorSpace, loadingManager, (tex) => {
        planetMaterial.specularMap = tex;
        planetMaterial.needsUpdate = true;
      });
    }

    const planetMesh = new THREE.Mesh(
      new THREE.SphereGeometry(data.radius, 48, 32),
      planetMaterial
    );
    tiltGroup.add(planetMesh);

    let cloudMesh = null;
    if (data.cloudsTexture) {
      const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        roughness: 0.9,
      });
      new THREE.TextureLoader(loadingManager).load(
        `${import.meta.env.BASE_URL}textures/${data.cloudsTexture}`,
        (tex) => {
          cloudMat.alphaMap = tex;
          cloudMat.needsUpdate = true;
        },
        undefined,
        () => {
          cloudMesh.visible = false;
        }
      );
      cloudMesh = new THREE.Mesh(
        new THREE.SphereGeometry(data.radius * 1.018, 48, 32),
        cloudMat
      );
      tiltGroup.add(cloudMesh);
    }

    if (data.atmosphereTexture) {
      const atmoMat = new THREE.MeshStandardMaterial({
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        roughness: 0.85,
      });
      const atmoMesh = new THREE.Mesh(
        new THREE.SphereGeometry(data.radius * 1.015, 48, 32),
        atmoMat
      );
      new THREE.TextureLoader(loadingManager).load(
        `${import.meta.env.BASE_URL}textures/${data.atmosphereTexture}`,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          atmoMat.map = tex;
          atmoMat.needsUpdate = true;
        },
        undefined,
        () => {
          atmoMesh.visible = false;
        }
      );
      tiltGroup.add(atmoMesh);
      cloudMesh = atmoMesh;
    }

    if (data.id === 'earth') {
      const atmosphere = new THREE.Mesh(
        new THREE.SphereGeometry(data.radius * 1.05, 40, 28),
        createAtmosphereMaterial()
      );
      tiltGroup.add(atmosphere);
    }

    if (data.ring) {
      const ringGeo = createRadialRingGeometry(data.ring.innerRadius, data.ring.outerRadius);
      const ringMat = new THREE.MeshStandardMaterial({
        transparent: true,
        alphaTest: 0.02,
        side: THREE.DoubleSide,
        depthWrite: false,
        roughness: 0.85,
        metalness: 0.0,
      });
      loadBodyTexture(data.ring.texture, 'saturn_ring', '#d9c89e', loadingManager, (tex) => {
        ringMat.map = tex;
        ringMat.needsUpdate = true;
      });

      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      tiltGroup.add(ringMesh);
    }

    const { label, element } = createBodyLabel(data);
    systemGroup.add(label);
    labels.push({ id: data.id, label, element });

    objects.set(data.id, {
      data,
      orbitGroup,
      systemGroup,
      tiltGroup,
      planetMesh,
      cloudMesh,
      hitSphere,
      labelElement: element,
      orbitAngle: data.startAngle,
      rotationAngle: 0,
    });
  }

  const labelVec = new THREE.Vector3();
  const earthVec = new THREE.Vector3();
  const camVec = new THREE.Vector3();

  // Priority ranking for overlap culling so selected body and major bodies win <40px collisions.
  const priorityRank = (id, selectedId) => {
    if (id === selectedId) return 0;
    if (id === 'sun') return 1;
    if (id === 'earth') return 2;
    if (id === 'saturn' || id === 'jupiter') return 3;
    if (id === 'moon') return 5;
    return 4;
  };

  return {
    objects,
    orbitLines,
    labels,
    hitSpheres,
    getSunMaterial() {
      return sunMaterial;
    },
    update(dt, elapsedTime) {
      if (sunMaterial) {
        sunMaterial.uniforms.uTime.value = elapsedTime;
      }

      for (const entry of objects.values()) {
        const { data, systemGroup, planetMesh } = entry;

        if (data.orbitRadius > 0) {
          entry.orbitAngle += data.orbitSpeed * SPEED_FACTOR * dt;
          systemGroup.position.set(
            Math.cos(entry.orbitAngle) * data.orbitRadius,
            0,
            Math.sin(entry.orbitAngle) * data.orbitRadius
          );
        }

        entry.rotationAngle += data.rotSpeed * dt;
        planetMesh.rotation.y = entry.rotationAngle;
        if (entry.cloudMesh) {
          entry.cloudMesh.rotation.y = entry.rotationAngle * 1.15;
        }
      }
    },
    updateLabels(camera, selectedId, showLabels, viewportWidth, viewportHeight) {
      if (!showLabels) {
        for (const item of labels) {
          item.label.visible = false;
        }
        return;
      }

      camera.getWorldPosition(camVec);
      const earthEntry = objects.get('earth');
      let distToEarth = Infinity;
      if (earthEntry) {
        earthEntry.systemGroup.getWorldPosition(earthVec);
        distToEarth = camVec.distanceTo(earthVec);
      }

      const sorted = [...labels].sort(
        (a, b) => priorityRank(a.id, selectedId) - priorityRank(b.id, selectedId)
      );
      const placed = [];

      for (const item of sorted) {
        if (item.id === 'moon' && selectedId !== 'earth' && selectedId !== 'moon' && distToEarth >= 25) {
          item.label.visible = false;
          continue;
        }

        item.label.getWorldPosition(labelVec);
        const dist = camVec.distanceTo(labelVec);
        labelVec.project(camera);

        if (labelVec.z > 1 || labelVec.z < -1) {
          item.label.visible = false;
          continue;
        }

        const sx = (labelVec.x * 0.5 + 0.5) * viewportWidth;
        const sy = (-labelVec.y * 0.5 + 0.5) * viewportHeight;
        const halfW = (item.element.offsetWidth || 60) * 0.5 + 8;
        const halfH = (item.element.offsetHeight || 20) * 0.5 + 4;

        const isSelected = item.id === selectedId;
        let overlaps = false;
        if (!isSelected) {
          for (const pos of placed) {
            const dx = Math.abs(sx - pos.x);
            const dy = Math.abs(sy - pos.y);
            if (Math.hypot(dx, dy) < 40 || (dx < halfW + pos.halfW && dy < halfH + pos.halfH)) {
              overlaps = true;
              break;
            }
          }
        }

        if (overlaps) {
          item.label.visible = false;
          continue;
        }

        item.label.visible = true;
        placed.push({ x: sx, y: sy, halfW, halfH });

        const opacity = isSelected ? 1 : THREE.MathUtils.clamp(1.12 - dist / 320, 0.36, 0.94);
        item.element.style.opacity = opacity.toFixed(2);
      }
    },
    setScale(scaleValue) {
      // Scale primary planet SystemGroups; Moon inherits Earth's scale automatically.
      for (const entry of objects.values()) {
        if (entry.data.type === 'planet') {
          entry.systemGroup.scale.setScalar(scaleValue);
        }
      }
    },
    setOrbitsVisible(visible) {
      for (const line of orbitLines) {
        line.visible = visible;
      }
    },
    setLabelsVisible(visible) {
      for (const item of labels) {
        item.label.visible = visible;
      }
    },
    setHoveredId(hoveredId) {
      for (const item of labels) {
        item.element.classList.toggle('is-hovered', item.id === hoveredId);
      }
    },
    setSelectedId(selectedId) {
      for (const item of labels) {
        item.element.classList.toggle('is-selected', item.id === selectedId);
      }
    },
  };
}
