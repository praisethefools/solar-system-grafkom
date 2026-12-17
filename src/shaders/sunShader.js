import * as THREE from 'three';

const sunVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const sunFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uSunMap;
  uniform float uHasMap;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vLocalPos;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float valueNoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);

    return mix(nxy0, nxy1, f.z);
  }

  float fbm(vec3 p) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      value += amp * valueNoise(p);
      p *= 2.03;
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);

    // 3D local coordinates prevent UV seam artifacts at the poles.
    vec3 samplePos = normalize(vLocalPos) * 3.8 + vec3(uTime * 0.14, -uTime * 0.09, uTime * 0.11);
    float turbulence = fbm(samplePos);
    float detail = fbm(samplePos * 2.2 - vec3(uTime * 0.18));
    float plasma = clamp(turbulence * 0.68 + detail * 0.42, 0.0, 1.0);

    vec3 coreColor = vec3(1.0, 0.949, 0.651);
    vec3 midColor = vec3(1.0, 0.58, 0.12);
    vec3 edgeColor = vec3(1.0, 0.416, 0.0);

    vec3 proceduralColor = mix(edgeColor, midColor, smoothstep(0.2, 0.58, plasma));
    proceduralColor = mix(proceduralColor, coreColor, smoothstep(0.55, 0.9, plasma));

    vec2 flowUv = vUv + vec2(uTime * 0.008, sin(vUv.x * 6.283 + uTime * 0.4) * 0.004);
    vec3 texColor = texture2D(uSunMap, flowUv).rgb;
    vec3 baseColor = mix(proceduralColor, texColor * (0.85 + plasma * 0.45), uHasMap * 0.78);

    float fresnel = pow(1.0 - clamp(dot(normal, viewDir), 0.0, 1.0), 2.5);
    vec3 finalColor = mix(baseColor, edgeColor * 1.15, fresnel * 0.65);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

const sunGlowVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const sunGlowFragmentShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    // BackSide normals point inward, so dot(-N, V) peaks toward the center silhouette.
    float rim = clamp(dot(-normal, viewDir), 0.0, 1.0);
    float glow = pow(rim, 3.0) * 0.72;
    vec3 color = mix(vec3(1.0, 0.416, 0.0), vec3(1.0, 0.92, 0.62), rim);
    gl_FragColor = vec4(color, glow);
  }
`;

const atmosphereFragmentShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    float intensity = pow(clamp(0.75 - dot(-normal, viewDir), 0.0, 1.0), 2.6);
    gl_FragColor = vec4(0.35, 0.68, 1.0, intensity * 0.42);
  }
`;

export function createSunMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunMap: { value: null },
      uHasMap: { value: 0 },
    },
    vertexShader: sunVertexShader,
    fragmentShader: sunFragmentShader,
  });
}

export function createSunGlowMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: sunGlowVertexShader,
    fragmentShader: sunGlowFragmentShader,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

export function createAtmosphereMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: sunGlowVertexShader,
    fragmentShader: atmosphereFragmentShader,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}
