# System & Visual Design Document
## Solar System Explorer 3D (Three.js)

Dokumen ini mendefinisikan arsitektur teknis, *scene graph*, parameter visual, algoritma kunci, UI/UX, dan struktur proyek yang sesuai dengan implementasi kode aktual di repositori.

---

## 1. Arsitektur Teknologi
- **Bundler & Dependensi:** Vite (`8.4.4`) dan Three.js (`0.187.0`) dengan `--save-exact` dan `package-lock.json` terkunci.
- **Rendering:** `three` + `OrbitControls` + `CSS2DRenderer` (label 3D).
- **UI:** HTML5 + CSS3 murni, gaya *floating glassmorphism* penuh layar di atas `<canvas>` dengan fallback `@supports not (backdrop-filter: blur(1px))`.
- **Tekstur:**
  - *Primary:* berkas tekstur Solar System Scope (`CC BY 4.0`) di `public/textures/` (`.jpg`, `.png`, dan `.tif`).
  - *TIFF Decoding:* `earth_normal_map.tif` dan `earth_specular_map.tif` (8K `adobe_deflate` + *predictor* `2`) didekode per strip via `UTIF.decode` + `DecompressionStream('deflate')` lalu di-*downsample* ke lebar `2048 px` di `src/utils/textureGenerator.js` (fallback ke `TIFFLoader` bila dibutuhkan).
  - *Fallback:* `createProceduralTexture()` di `src/utils/textureGenerator.js` dipakai langsung bila berkas tekstur gagal dimuat atau belum tersedia.
  - Seluruh tekstur warna memakai `THREE.SRGBColorSpace`; *normal/specular map* memakai `THREE.NoColorSpace`.
- **Deploy & Target:** `base: './'` di `vite.config.js` (siap GitHub Pages / Vercel); mendukung browser desktop, tablet (`640–1023px`), dan seluler (`< 640px`) berbasis *pointer events*.

## 2. Scene Graph

```text
THREE.Scene
├── MilkyWayDome       (Mesh SphereGeometry r=420, BackSide, stars_milky_way.jpg)
├── Starfield          (Points, 2500 bintang pada radius 180–350)
├── AsteroidBelt       (Group, radius 26–30: 480 batu 3D InstancedMesh + 720 debu Points, berotasi perlahan)
├── Lighting
│   ├── PointLight     (posisi [0,0,0], intensity 2.5, decay 0)
│   └── AmbientLight   (intensity 0.45)
├── SunGroup
│   ├── SunMesh        (ShaderMaterial uTime + sun.jpg, castShadow = false)
│   ├── SunGlowMesh    (Fresnel, additive, BackSide, radius × 1.25)
│   ├── HitSphere      (invisible, radius × 1.2)
│   └── CSS2DObject    (label "Matahari")
└── PlanetsRoot
    └── <Planet>OrbitGroup        (pivot [0,0,0]; TIDAK diskalakan)
        ├── OrbitLine             (LineLoop, 128 segmen)
        └── <Planet>SystemGroup   (posisi [r·cosθ, 0, r·sinθ]; DISKALAKAN oleh slider)
            ├── HitSphere         (invisible, radius = max(1.6 × radius, 0.9))
            ├── CSS2DObject       (label nama benda langit)
            ├── TiltGroup         (rotation.z = degToRad(tilt))
            │   ├── PlanetMesh    (rotation.y += rotSpeed * dt)
            │   ├── Cloud/Atmo    (earth_clouds.jpg / venus_atmosphere.jpg)
            │   ├── Atmosphere    (khusus Bumi: Fresnel ShaderMaterial)
            │   └── SaturnRing    (khusus Saturnus: RingGeometry radial UV)
            └── (anak Bumi) BulanOrbitGroup
                ├── OrbitLine
                └── BulanSystemGroup -> HitSphere + CSS2DObject + TiltGroup -> MoonMesh
```

**Keputusan kunci:** Slider skala diterapkan pada **`SystemGroup`** planet utama, bukan pada `OrbitGroup` maupun mesh tunggal. Dengan begitu jarak orbit tetap, sementara Bulan (di dalam `BumiSystemGroup`) dan cincin Saturnus ikut membesar secara proporsional tanpa saling bertabrakan.

## 3. Parameter Visual

### 3.1 Tabel Data Aktual (`src/data/planetsData.js`)
| Benda | Radius | Jarak Orbit | Orbit speed (base) | Rot speed | Tilt | Periode nyata (hari) | ID (Key) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Matahari | `4.5` | `0` | `0` | `0.15` | `0°` | — | `sun` (`0`) |
| Merkurius | `0.45` | `8` | `1.60` | `0.40` | `0.03°` | `88` | `mercury` (`1`) |
| Venus | `0.85` | `12` | `1.15` | `-0.20` | `177°` | `225` | `venus` (`2`) |
| Bumi | `0.95` | `17` | `0.90` | `1.20` | `23.4°` | `365.25` | `earth` (`3`) |
| Mars | `0.65` | `22` | `0.70` | `1.10` | `25.2°` | `687` | `mars` (`4`) |
| Jupiter | `2.20` | `35` | `0.40` | `2.20` | `3.1°` | `4333` | `jupiter` (`5`) |
| Saturnus | `1.85` *(cincin 2.4–4.0)* | `45` | `0.28` | `2.00` | `26.7°` | `10759` | `saturn` (`6`) |
| Bulan | `0.26` | `2.0` dari Bumi | `2.80` | `0.50` | `6.7°` | `27.3` | `moon` (`7`) |
| Uranus | `1.35` | `55` | `0.20` | `-1.40` | `97.8°` | `30687` | `uranus` (`8`) |
| Neptunus | `1.30` | `64` | `0.15` | `1.80` | `28.3°` | `60182` | `neptune` (`9`) |
| Sabuk Asteroid | partikel | `26–30` | `0.25` | — | — | — | — |

**Konstanta waktu:** `SPEED_FACTOR = 0.2`. Sudut orbit bertambah `orbitSpeed × SPEED_FACTOR × delta × timeScale`, sedangkan rotasi sumbu memakai `rotSpeed × delta × timeScale`.

### 3.2 Batas Skala (`0.50x–1.50x`)
Dengan selisih jarak orbit antarplanet berdekatan (Jupiter–Saturnus `10 u`, Venus–Bumi `5 u`, Bumi–Mars `5 u`, Saturnus–Uranus `10 u`, Uranus–Neptunus `9 u`), pembatasan skala maksimal **`1.50x`** menjaga agar planet dan Bulan maupun cincin Saturnus tidak saling bersinggungan pada posisi konjungsi.

### 3.3 Transformasi
1. **Translation:** `x = r·cosθ`, `z = r·sinθ` pada `SystemGroup.position` untuk tiap planet dan Bulan.
2. **Rotation:** `planetMesh.rotation.y` diperbarui tiap frame (lapisan awan/atmosfer berotasi `1.15×` lebih cepat); *axial tilt* diterapkan pada `TiltGroup.rotation.z`.
3. **Scaling:** `systemGroup.scale.setScalar(currentScale)` di-*lerp* halus (`1 - exp(-8 * delta)`) ke `state.planetScale`.

### 3.4 Material, Shader & Pencahayaan
- **Matahari:** `ShaderMaterial` (`sunVertexShader` / `sunFragmentShader`) memadukan *3D fbm value noise* (`uTime`), tekstur `sun.jpg` (`uSunMap`), dan rim Fresnel, ditambah `SunGlowMesh` (`BackSide`, `AdditiveBlending`).
- **Bumi:** `MeshPhongMaterial` (`specular: 0x6688aa`, `shininess: 22`, `normalScale: (0.85, 0.85)`) dengan `earth_daymap.jpg`, `earth_normal_map.tif`, `earth_specular_map.tif`, dan injeksi `onBeforeCompile` yang memadukan `earth_nightmap.jpg` pada sisi yang membelakangi Matahari (`dot(vEarthWorldNormal, normalize(-vEarthWorldPos))`), ditambah lapisan `earth_clouds.jpg` (`alphaMap`) dan `AtmosphereMesh` Fresnel.
- **Planet Lain & Cincin Saturnus:** `MeshStandardMaterial` (`roughness: 0.75`, `metalness: 0.05`). Cincin Saturnus (`RingGeometry(2.4, 4.0, 128)`) memakai `saturn_ring_alpha.png` dengan pemetaan ulang UV radial.
- **Pencahayaan:** `PointLight(0xfff3d6, 2.5, 0, 0)` di `[0, 0, 0]` (`castShadow = false`) + `AmbientLight(0x28324a, 0.45)`.

### 3.5 Kamera, Navigasi & Label 3D
- `PerspectiveCamera(50, aspect, 0.1, 1400)` dengan jarak *overview* dinamis `computeOverviewDistance(aspect)`: `systemRadius = maxExtent * 1.1` (`64 + 1.3` dari Neptunus `× 1.1 = 71.83`), `dist = systemRadius / sin(25°)` bila `aspect >= 1`, atau dibagi `max(aspect, 0.35)` untuk layar potret; dihitung ulang saat `resize`.
- **Tiga Preset Kamera:** `Overview` (`R`), `Tampak Atas` (`T`), dan `Tampak Samping` (`S`) dengan transisi *lerp* `1 - exp(-6 * delta)`.
- **Camera Follow:** Saat fokus ke benda langit, posisi kamera digeser mengikuti perpindahan dunia objek setiap frame (`camera.position.add(moveDelta)`) agar `OrbitControls` tetap bebas memutar/zoom.
- **Label 3D (`CSS2DRenderer` + `updateLabels`):** Tanpa border kotak; opasitas berkurang seiring jarak; label Bulan hanya tampil saat Bumi/Bulan dipilih atau jarak kamera ke Bumi `< 25`; tumpang tindih `< 40 px` atau bertabrakan bounding-box disaring berdasarkan prioritas (`selected > sun > earth > saturn/jupiter > lain > moon`).

### 3.6 Raycasting
- Target Raycaster adalah `HitSphere` tiap benda langit (`pointerdown`/`pointerup` dengan ambang geser `5 px` untuk membedakan klik vs drag kamera), sekaligus mengaburkan fokus input range bila pengguna mengklik kanvas.

## 4. Desain UI/UX
- **Konsep:** *Full-bleed* `<canvas>` (`position: fixed; inset: 0`) dengan panel mengambang bergaya *glassmorphism*.
- **Token CSS (`src/style.css`):** `--glass-bg: rgba(14, 18, 32, 0.58)`, `--glass-bg-strong: rgba(14, 18, 32, 0.82)`, `--glass-border: rgba(255, 255, 255, 0.12)`, `--glass-blur: blur(16px) saturate(140%)`, `--accent: #ffb86b`, tipografi `Inter, system-ui, sans-serif` dengan `tabular-nums`. `backdrop-filter` dibatasi hanya pada 2 elemen utama (`.hud-dock` dan `.info-card`).
- **Komponen Desktop (`>= 1024px`):**
  - Kiri-atas: brand pill (`Solar System 3D`, `Grafika Komputer ITS`, chip status `Kecepatan 1.0x · <Objek>`).
  - Tengah-atas: segmented control preset kamera (`Overview`, `Tampak Atas`, `Tampak Samping`).
  - Kanan-atas: chip FPS dan tombol `Panduan`.
  - Kiri: daftar 10 benda langit (`220px`) dengan thumbnail bola 3D hasil proyeksi dari tekstur asli (`renderSphereThumbnail`) dan badge tombol `0`–`9`.
  - Kanan: Info Card (`320px`, animasi geser+fade `200 ms`, update telemetri `10 Hz`).
  - Bawah-tengah: dock pill ringkas (`Putar/Jeda`, `Reset (R)`, slider `Kecepatan`, slider `Skala`, tombol `Pengaturan` yang membuka popover `Cahaya Matahari`, `Ambient`, dan switch `Orbit`/`Label`/`Asteroid`).
- **Responsif:** `640–1023px` menyusutkan daftar objek menjadi *icon rail* `48px` (melebar saat hover/klik); `< 640px` memakai *chip strip* horizontal *scroll-snap*, dock ringkas, dan *bottom sheet* (`max-height: 55dvh`, gestur usap ke bawah).

## 5. Struktur Direktori Aktual

```text
.
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── vite.config.js
├── docs/
│   ├── PRD.md
│   ├── DESIGN.md
│   ├── TEST_CHECKLIST.md
│   └── screenshots/            # overview.png, info-card.png, mobile.png
├── public/textures/            # 16 berkas tekstur planet, cincin, & Bima Sakti
└── src/
    ├── main.js
    ├── style.css
    ├── data/planetsData.js
    ├── interactions/
    │   ├── keyboard.js
    │   ├── raycaster.js
    │   └── uiController.js
    ├── scene/
    │   ├── createLights.js
    │   ├── createParticles.js
    │   ├── createScene.js
    │   └── createSolarSystem.js
    ├── shaders/sunShader.js
    └── utils/textureGenerator.js
```

## 6. State, Alur Data & Loop Animasi (`src/main.js`)
Objek tunggal `state`:
```js
const state = {
  playing: true, timeScale: 1, planetScale: 1.0, sunIntensity: 2.5, ambient: 0.45,
  showOrbits: true, showLabels: true, showAsteroids: true,
  selectedId: null, followMode: false
};
```
Urutan `animate()` per frame:
1. `delta = Math.min(clock.getDelta(), 0.05)`; `dt = state.playing ? delta * state.timeScale : 0`; `shaderTime += delta`.
2. `solarSystem.update(dt, shaderTime)` dan `particles.update(dt)`.
3. *Lerp* skala planet ke `state.planetScale`.
4. Update *camera follow* atau transisi preset kamera (memakai `delta`).
5. `controls.update()` -> `renderer.render(scene, camera)` -> `solarSystem.updateLabels(...)` -> `labelRenderer.render(scene, camera)`.
6. Update telemetri Info Card tiap `100 ms` dan FPS counter tiap `500 ms`.

## 7. Daftar Tekstur & Kredit
Seluruh berkas tekstur di `public/textures/` (`sun.jpg`, `mercury.jpg`, `venus.jpg`, `venus_atmosphere.jpg`, `earth_daymap.jpg`, `earth_nightmap.jpg`, `earth_normal_map.tif`, `earth_specular_map.tif`, `earth_clouds.jpg`, `moon.jpg`, `mars.jpg`, `jupiter.jpg`, `saturn.jpg`, `saturn_ring_alpha.png`, `uranus.jpg`, `neptune.jpg`, `stars_milky_way.jpg`) berasal dari [Solar System Scope](https://www.solarsystemscope.com/textures/) dengan lisensi **CC BY 4.0**.
