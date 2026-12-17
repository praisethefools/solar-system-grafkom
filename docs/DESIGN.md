# System & Visual Design Document v2
## Solar System Explorer 3D (Three.js)

Dokumen ini mendefinisikan arsitektur teknis, *scene graph*, parameter visual, algoritma kunci, UI/UX, dan struktur proyek. Seluruh nilai di sini adalah **nilai final** yang dipakai di `planetsData.js`.

---

## 1. Arsitektur Teknologi
- **Bundler:** Vite. **Rendering:** `three` + `OrbitControls` + `CSS2DRenderer` (label).
- **Versi:** kunci eksak saat instalasi: `npm install three vite --save-exact`, commit `package-lock.json`.
- **UI:** HTML5 + CSS3 murni, *dark glassmorphism* di atas `<canvas>`.
- **Tekstur:**
  - *Primary:* file CC0 di `public/textures/` (resolusi 1K–2K, format `.jpg`).
  - *Fallback:* `textureGenerator.js` (HTML5 Canvas). Dipakai otomatis per-planet bila file gagal dimuat (`LoadingManager.onError`).
  - Semua tekstur warna: `texture.colorSpace = THREE.SRGBColorSpace`.
- **Deploy:** GitHub Pages / Vercel (jika Pages, set `base: '/<nama-repo>/'` di `vite.config.js`).
- **Target:** desktop, Chrome/Edge/Firefox terbaru.

## 2. Scene Graph

```text
THREE.Scene
├── Starfield          (Points, 2500)
├── AsteroidBelt       (Points, 1200, berotasi perlahan)
├── Lighting
│   ├── AmbientLight
│   └── PointLight     (posisi [0,0,0])
├── SunGroup
│   ├── SunMesh        (ShaderMaterial, castShadow = false)
│   └── SunGlowMesh    (Fresnel, additive, BackSide)
└── PlanetsRoot
    ├── <Planet>OrbitGroup        (pivot [0,0,0]; TIDAK diskalakan)
    │   ├── OrbitLine             (LineLoop)
    │   └── <Planet>SystemGroup   (posisi [r·cosθ, 0, r·sinθ]; DISKALAKAN oleh slider)
    │       ├── HitSphere         (invisible, radius = 1.6 × radius visual, min 0.9)
    │       ├── TiltGroup         (rotation.z = axial tilt)
    │       │   └── PlanetMesh    (rotation.y += rotSpeed)
    │       └── (khusus Bumi) AtmosphereMesh, MoonOrbitPivot → MoonMesh
    │       └── (khusus Saturnus) SaturnRingMesh (di dalam TiltGroup)
```

**Keputusan kunci:** slider skala diterapkan pada **`SystemGroup`**, bukan pada mesh. Dengan begitu Bulan (anak Bumi) dan cincin ikut membesar secara proporsional, sehingga Bulan tidak menabrak Bumi pada skala besar. `OrbitGroup` tidak diskalakan sehingga jarak orbit tetap.

## 3. Parameter Visual

### 3.1 Tabel Data Final
| Benda | Radius | Jarak Orbit | Orbit speed (base) | Rot speed | Tilt | Periode nyata (hari) | ID |
|-------|--------|-------------|--------------------|-----------|------|----------------------|----|
| Matahari | 4.5 | 0 | 0 | 0.15 | 0° | — | `sun` (key 0) |
| Merkurius | 0.45 | 8 | 1.60 | 0.40 | 0.03° | 88 | `mercury` (1) |
| Venus | 0.85 | 12 | 1.15 | −0.20 | 177° | 225 | `venus` (2) |
| Bumi | 0.95 | 17 | 0.90 | 1.20 | 23.4° | 365.25 | `earth` (3) |
| Mars | 0.65 | 22 | 0.70 | 1.10 | 25.2° | 687 | `mars` (4) |
| Jupiter | 2.20 | 35 | 0.40 | 2.20 | 3.1° | 4333 | `jupiter` (5) |
| Saturnus | 1.85 (cincin 2.4–4.0) | 45 | 0.28 | 2.00 | 26.7° | 10759 | `saturn` (6) |
| Bulan | 0.26 | 2.0 dari Bumi | 2.80 | 0.50 | 6.7° | 27.3 | `moon` (7) |
| Uranus | 1.35 | 55 | 0.20 | −1.40 | 97.8° | 30687 | `uranus` (8) |
| Neptunus | 1.30 | 64 | 0.15 | 1.80 | 28.3° | 60182 | `neptune` (9) |
| Sabuk Asteroid | partikel | 26–30 | 0.25 | — | — | — | — |

**Konstanta waktu:** sudut orbit efektif `θ += orbitSpeed × SPEED_FACTOR × delta × timeScale` dengan **`SPEED_FACTOR = 0.2`**. Pada 1× Bumi mengorbit ±35 detik, Merkurius ±20 detik, Saturnus ±112 detik, sehingga cukup tenang untuk diklik dan diamati, dan pada 5× masih terlihat jelas.
Rotasi sumbu memakai `rotSpeed × delta × timeScale` (tanpa SPEED_FACTOR).

> Catatan: kecepatan orbit **sengaja tidak proporsional** dengan aslinya (skala edukatif). Dinyatakan di Modal Bantuan.

### 3.2 Skema Data `planetsData.js`
```js
{
  id: 'earth', key: '3', type: 'planet',      // 'star' | 'planet' | 'moon'
  name: 'Bumi', radius: 0.95,
  orbitRadius: 17, orbitSpeed: 0.90, startAngle: 1.3, // rad, agar tidak sejajar saat awal
  rotSpeed: 1.20, tilt: 23.4,
  orbitalPeriodDays: 365.25,
  texture: 'earth.jpg', fallbackColor: '#2f6fd0',
  facts: ['…', '…'],                           // 1–2 kalimat
  parent: null                                 // 'earth' untuk Bulan
}
```

### 3.3 Batas Skala (Mengapa Maks 1.5×)
Cek konjungsi terburuk (dua planet bersebelahan sejajar di sisi yang sama), dengan `s` = skala:
- Saturnus ↔ Jupiter: selisih 10 vs `2.2s + 4.0s = 6.2s` → aman bila `s < 1.61`
- Bumi(+Bulan) ↔ Venus: selisih 5 vs `2.26s + 0.85s = 3.11s` → aman bila `s < 1.60`
- Bumi(+Bulan) ↔ Mars: selisih 5 vs `2.91s` → aman bila `s < 1.72`

Maka slider dibatasi **0.5×–1.5×**. Matahari tidak diskalakan.

### 3.4 Transformasi
1. **Translation:** `x = r·cosθ`, `z = r·sinθ` pada `SystemGroup.position`; Bulan: pivot berotasi `y`, mesh di `[moonDistance, 0, 0]`.
2. **Rotation:** `planetMesh.rotation.y += rotSpeed·delta·timeScale`; axial tilt pada `TiltGroup.rotation.z`.
3. **Scaling:** `systemGroup.scale.setScalar(s)`; transisi halus (lerp ke target skala, faktor ±8/detik) agar slider tidak "melompat".

### 3.5 Material & Pencahayaan
- **Matahari:** `ShaderMaterial` (uniform `uTime`); glow: mesh lebih besar (×1.25), `BackSide`, `AdditiveBlending`, `transparent`, `depthWrite=false`.
- **Planet:** `MeshStandardMaterial` (`roughness 0.75`, `metalness 0.05`).
- **Cincin Saturnus:** `RingGeometry(2.4, 4.0, 128)`, `MeshBasicMaterial`/Standard, `transparent`, `side: DoubleSide`, `depthWrite=false`. **UV harus di-remap radial** (RingGeometry bawaan planar):
  ```js
  const pos = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5);
  }
  ```
  Kemiringan cincin: `rotation.x = -π/2` agar rata pada bidang ekuator, lalu ikut TiltGroup.
- **Lampu:**
  - `PointLight(0xfff3d6, intensity 2.5, distance 0, decay 0)` di pusat. `castShadow` default `false`.
  - `AmbientLight(0x28324a, 0.45)`.
  - Slider UI: intensitas Matahari `0–5` (default 2.5), ambient `0–1.5` (default 0.45).
- **Renderer:** `antialias: true`, `setPixelRatio(Math.min(devicePixelRatio, 2))`, `outputColorSpace = SRGBColorSpace`.

### 3.6 Kamera & Navigasi
- `PerspectiveCamera(50, aspect, 0.1, 1000)`, posisi awal `(0, 32, 65)`.
- `OrbitControls`: `enableDamping`, `dampingFactor 0.06`, `minDistance 4`, `maxDistance 180`.
- **Camera follow (algoritma):** tiap frame, setelah posisi planet diperbarui:
  ```js
  planet.getWorldPosition(newPos);
  const delta = newPos.clone().sub(controls.target); // gerak planet sejak frame lalu
  camera.position.add(delta);                        // kamera ikut terbawa
  controls.target.copy(newPos);                      // lalu target menempel ke planet
  ```
  Bila baru memilih planet: lerp `controls.target` dan jarak kamera ke `followDistance = max(radius×6, 6)` dengan faktor `1 − exp(−6·delta)` (±0.4 detik), baru berpindah ke mode di atas setelah jarak < ε.
- **Reset (`R`):** lerp target ke `(0,0,0)` dan posisi kamera ke posisi awal, lalu lepas follow.
- **Clamp delta:** `delta = Math.min(clock.getDelta(), 0.05)` (mencegah lompatan setelah tab di-background).

### 3.7 Particle System & Shader
1. **Starfield:** 2.500 titik pada bola radius 180–350; atribut `color` (putih/kebiruan/kekuningan) dan `size`; `PointsMaterial` (`sizeAttenuation`, `vertexColors`).
2. **Asteroid Belt:** 1.200 titik, radius `26–30`, `y ∈ [−0.8, 0.8]`; grup berotasi `0.25 × 0.2 × timeScale`.
3. **Shader Matahari (`sunShader.js`):**
   - Vertex: teruskan `vNormal`, `vUv`, `vViewPosition`.
   - Fragment: noise (value/simplex sederhana) × `uTime` untuk pola plasma, campur `#fff2a6` (inti) → `#ff6a00` (tepi), tambah rim `pow(1.0 - dot(N, V), 2.5)`.

### 3.8 Raycasting
- Target klik = `HitSphere` tiap objek (bukan mesh), agar Merkurius dan Bulan mudah diklik.
- Bedakan klik dan drag: abaikan jika perpindahan pointer > 5 px antara `pointerdown` dan `pointerup`.
- Hover: kursor `pointer`, label objek menyala.

## 4. Desain UI/UX

```text
+---------------------------------------------------------------------------+
| Solar System 3D     [☉ Me Ve Bu Ma Ju Sa Bl]                  FPS 60  [?] |
+---------------------------------------------------------------------------+
|                                                                           |
|                         3D CANVAS VIEWPORT                                |
|                                                   +---------------------+ |
|                                                   | INFO CARD           | |
|                                                   | Bumi (Planet)       | |
|                                                   | Radius 0.95 · 17 u  | |
|                                                   | Periode 365.25 hari | |
|                                                   | Tilt 23.4°          | |
|                                                   | Orbit 128.4° Rot 32°| |
|                                                   | Skala 1.0×          | |
|                                                   | Fakta…              | |
|                                                   | [Reset Kamera (R)]  | |
|                                                   +---------------------+ |
+---------------------------------------------------------------------------+
| [▶/⏸] Kecepatan [==o--] 1.0×  Skala [==o--] 1.0×                          |
| Cahaya Matahari [===o-]  Ambient [=o---]  [✓]Orbit [✓]Label [✓]Asteroid   |
+---------------------------------------------------------------------------+
```

- Info Card dibuat dengan `display:none` saat tidak ada pilihan; update angka tiap 100 ms (bukan tiap frame).
- Shortcut tidak aktif ketika fokus berada pada `input[type=range]` (cek `event.target`), kecuali `Esc`.
- Modal Bantuan: fokus terkunci, ditutup dengan `Esc`/klik latar.
- Warna: latar panel `rgba(10,14,28,.55)` + `backdrop-filter: blur(12px)`, aksen `#ffb347`.
- Aksesibilitas: kontras teks ≥ 4.5:1, `aria-label` pada tombol ikon.

## 5. Struktur Direktori

```text
solar-system-explorer/
├── index.html
├── package.json / package-lock.json
├── vite.config.js
├── README.md
├── docs/
│   ├── PRD.md
│   ├── DESIGN.md
│   └── TEST_CHECKLIST.md
├── public/textures/            # sun.jpg, mercury.jpg, … saturn_ring.png
└── src/
    ├── main.js                 # bootstrap, loop animasi, state global
    ├── style.css
    ├── data/planetsData.js
    ├── shaders/sunShader.js
    ├── utils/textureGenerator.js
    ├── scene/
    │   ├── createScene.js
    │   ├── createLights.js
    │   ├── createSolarSystem.js
    │   └── createParticles.js
    └── interactions/
        ├── raycaster.js
        ├── keyboard.js
        └── uiController.js
```

## 6. State & Alur Data
Satu objek `state` di `main.js`, dibaca modul lain (tidak ada framework):
```js
const state = {
  playing: true, timeScale: 1, planetScale: 1, sunIntensity: 2.5, ambient: 0.45,
  showOrbits: true, showLabels: true, showAsteroids: true,
  selectedId: null, followMode: false
};
```
Alur: **Input** (`raycaster`/`keyboard`/`uiController`) → ubah `state` / panggil `selectObject(id)` → **Loop** di `main.js` membaca `state` → memperbarui scene & Info Card.

## 7. Urutan Loop Animasi (`main.js`)
1. `delta = min(clock.getDelta(), 0.05)`; `dt = state.playing ? delta × state.timeScale : 0`
2. `uTime += delta` (shader tetap bergerak saat pause).
3. Update orbit θ, posisi `SystemGroup`, rotasi planet, pivot Bulan, sabuk asteroid (memakai `dt`).
4. Lerp skala ke `state.planetScale`.
5. Camera follow / transisi (memakai `delta`, bukan `dt`, agar tetap halus saat pause).
6. `controls.update()` → render WebGL → render label (`CSS2DRenderer`).
7. Update Info Card (throttle 100 ms) dan FPS counter.

## 8. Pemetaan Konsep → Kode (Bahan Tanya-Jawab)
| Konsep | File & fungsi | Pertanyaan yang mungkin muncul |
|--------|---------------|--------------------------------|
| Scene graph / hierarki | `createSolarSystem.js` | Mengapa Bulan anak `EarthSystemGroup`? |
| Translation | `main.js` (update orbit) | Dari mana rumus `cos/sin`? |
| Rotation & tilt | `TiltGroup` | Mengapa tilt di group, bukan di mesh? |
| Scaling | `SystemGroup.scale` | Mengapa jarak orbit tidak ikut skala? |
| Lighting | `createLights.js` | Beda Point vs Ambient? Apa itu `decay`? |
| Material | `MeshStandardMaterial` | Apa itu roughness/metalness (PBR)? |
| Shader | `sunShader.js` | Apa fungsi Fresnel? uniform vs varying? |
| Particle | `createParticles.js` | Mengapa `Points`, bukan 1.200 mesh? |
| Raycasting | `raycaster.js` | Bagaimana klik 2D → ray 3D? |
| Kamera | `main.js` follow | Mengapa kamera harus digeser bersama target? |

## 9. Pembagian Tugas & Kepemilikan File (Mengurangi Konflik Merge)

| Anggota | File yang dimiliki | Tanggung jawab presentasi |
|---------|-------------------|---------------------------|
| **A1 — Core, Lighting, Shader** | `main.js`, `createScene.js`, `createLights.js`, `sunShader.js`, `vite.config.js` | Render loop, kamera & follow, lighting, GLSL |
| **A2 — Objek, Transformasi, Partikel** | `planetsData.js`, `createSolarSystem.js`, `createParticles.js`, `textureGenerator.js`, `public/textures/` | Scene graph, transformasi, material/tekstur, particle |
| **A3 — Interaksi, UI, Dokumentasi** | `raycaster.js`, `keyboard.js`, `uiController.js`, `index.html`, `style.css`, `README.md`, `docs/` | Raycasting, shortcut, HUD, bantuan, video & slide |

*Jika berdua:* A1 memegang Core + Partikel + Shader; A2 memegang Planet/Transformasi + Interaksi/UI. File `main.js` boleh diubah anggota lain hanya lewat pull request.

**Kontrak antar-modul** (disepakati di M0 agar kerja paralel):
- `createSolarSystem()` mengembalikan `{ objects: Map<id, {systemGroup, planetMesh, hitSphere, data}>, orbitLines, update(dt), setScale(s) }`.
- `createParticles()` mengembalikan `{ starfield, asteroidBelt, update(dt) }`.
- `uiController` mengekspor `initUI(state, api)` dengan `api = { selectObject, resetCamera, setPlaying }`.

## 10. Daftar Tekstur & Kredit
| File | Sumber | Lisensi |
|------|--------|---------|
| `sun.jpg … saturn_ring.png` | Solar System Scope / NASA | CC0 / Public Domain *(verifikasi tiap file sebelum commit; catat URL di README)* |

Bila ada file yang lisensinya tidak jelas, ganti dengan tekstur prosedural dari `textureGenerator.js`.
