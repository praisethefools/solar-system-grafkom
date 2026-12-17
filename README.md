# Solar System Explorer 3D

Simulasi tata surya 3D interaktif berbasis web untuk Final Project mata kuliah Grafika Komputer, Departemen Teknik Informatika, Institut Teknologi Sepuluh Nopember (ITS).

![Three.js](https://img.shields.io/badge/Three.js-0.187.0-000000?logo=threedotjs)
![Vite](https://img.shields.io/badge/Vite-8.4.4-646CFF?logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-TODO-lightgrey)
![Live Demo](https://img.shields.io/badge/Live%20Demo-TODO-orange)

## Tangkapan Layar & Live Demo

**Live Demo:** TODO: isi URL deploy

![Tampilan overview tata surya 3D pada layar desktop 1440x900](docs/screenshots/overview.png)

| Fokus Bumi & Info Card (`1440x900`) | Tampilan Seluler (`390x844`) |
| --- | --- |
| ![Fokus kamera ke Bumi dengan lampu kota malam, awan, Bulan, dan Info Card terbuka](docs/screenshots/info-card.png) | ![Tata letak responsif seluler dengan chip objek horizontal dan kontrol bawah](docs/screenshots/mobile.png) |

## Ringkasan

Solar System Explorer 3D memvisualisasikan Matahari, delapan planet hingga Neptunus, Bulan, sabuk asteroid, dan medan bintang dalam kanvas WebGL penuh layar yang dapat dijelajahi secara waktu nyata. Aplikasi ini mendemonstrasikan pemodelan objek 3D, hierarki Scene Graph, transformasi geometris (*translation*, *rotation*, *scaling*), pencahayaan `PointLight` dan `AmbientLight`, pemetaan material serta tekstur (termasuk TIFF dan *day/night map*), animasi `requestAnimationFrame`, Raycasting, Particle System, serta custom GLSL Shader.

## Fitur Utama

### Simulasi
- Pemutaran dan penjedaan waktu simulasi (`Space` atau tombol Putar/Jeda) tanpa menghentikan kontrol kamera.
- Pengaturan kecepatan waktu simulasi dari `0.0x` hingga `5.0x` dan penskalaan ukuran planet (`0.50x` sampai `1.50x`).
- Sepuluh benda langit utama yang bergerak pada orbitnya: Matahari, Merkurius, Venus (rotasi *retrograde*), Bumi, Mars, Jupiter, Saturnus (dengan cincin radial), Bulan (mengorbit Bumi), Uranus (kemiringan sumbu `97.8°`), dan Neptunus.
- Dukungan preferensi aksesibilitas `prefers-reduced-motion: reduce` yang menjeda animasi secara bawaan saat aktif.

### Kamera & Interaksi
- Navigasi kamera bebas (`OrbitControls` dengan *damping*) untuk memutar, menggeser, dan memperbesar tampilan.
- Perhitungan jarak kamera `overview` otomatis berdasarkan radius sistem terluar dan rasio aspek layar saat awal maupun `resize`.
- Tiga preset sudut kamera (`Overview`, `Tampak Atas`, `Tampak Samping`) serta transisi *camera follow* halus mengikuti benda langit yang dipilih.
- Pemilihan objek via Raycasting klik pointer pada `HitSphere`, daftar objek di panel kiri, pintasan keyboard `0`–`9`, serta navigasi berurutan (`ArrowLeft` / `ArrowRight`).

### Visual (Shader & Particle)
- Custom GLSL Shader pada Matahari (`uTime`, *fbm value noise*, dan rim Fresnel) ditambah lapisan pendar aditif (`BackSide`).
- Shader atmosfer Fresnel pada Bumi, lapisan awan Bumi berotasi terpisah, serta lapisan atmosfer pada Venus.
- Material khusus Bumi (`MeshPhongMaterial` + `onBeforeCompile`) yang memadukan tekstur siang, normal map relief, specular map lautan, dan lampu kota sisi malam berdasarkan arah ke Matahari.
- Particle System menggunakan `THREE.Points` untuk `2.500` bintang (*Starfield*) dan `1.200` partikel sabuk asteroid, dilengkapi kubah latar Bima Sakti.

### Antarmuka Pengguna (UI)
- HUD mengambang bergaya *glassmorphism* di atas kanvas penuh (`position: fixed; inset: 0`), dilengkapi fallback untuk browser tanpa dukungan `backdrop-filter`.
- Thumbnail bola 3D pada daftar objek dan Info Card yang dirender langsung dari tekstur tiap benda langit.
- Info Card di sisi kanan yang memperbarui sudut orbit, sudut rotasi, dan skala aktif secara berkala (`10 Hz`).
- Popover Pengaturan (intensitas cahaya Matahari, ambient, dan *switch* Orbit/Label/Asteroid), modal Panduan dengan *focus trap*, serta tata letak responsif untuk tablet (`640–1023px`) dan seluler (`< 640px`, dengan *bottom sheet* dan gestur usap ke bawah).

## Pemetaan Konsep Grafika Komputer

| Unsur | Implementasi | File |
| --- | --- | --- |
| Objek 3D | 10 benda langit utama (`SphereGeometry`), cincin Saturnus (`RingGeometry`), awan/atmosfer, kubah Bima Sakti, dan `LineLoop` garis orbit | `src/scene/createSolarSystem.js` (`createSolarSystem`, `createRadialRingGeometry`, `createOrbitLine`), `src/data/planetsData.js` |
| Transformasi | **Translation** orbit `x = r·cosθ`, `z = r·sinθ` pada `SystemGroup`; **Rotation** sumbu `planetMesh.rotation.y` dan kemiringan sumbu pada `TiltGroup.rotation.z`; **Scaling** halus (*lerp*) pada `SystemGroup` planet utama | `src/scene/createSolarSystem.js` (`update`, `setScale`), `src/main.js` (`animate`) |
| Kamera & Navigasi | `PerspectiveCamera`, `OrbitControls`, jarak *overview* dinamis berbasis *aspect ratio*, transisi *lerp* ke preset kamera, serta *camera follow* mengikuti pergeseran posisi dunia objek | `src/scene/createScene.js` (`createScene`, `computeOverviewDistance`), `src/main.js` (`setCameraPreset`, `animate`) |
| Material & Tekstur | `MeshStandardMaterial`, `MeshPhongMaterial` + `onBeforeCompile` (*day/night*, `normalMap`, `specularMap`) untuk Bumi, pemetaan UV radial cincin Saturnus, dekoder TIFF (`DecompressionStream` + `TIFFLoader`), dan fallback Canvas prosedural | `src/scene/createSolarSystem.js` (`createSolarSystem`), `src/utils/textureGenerator.js` (`createProceduralTexture`, `loadBodyTexture`, `loadOptionalTexture`, `decodeDeflateTiffToTexture`) |
| Pencahayaan | `PointLight` di pusat `[0, 0, 0]` (`intensity` default `2.5`, `decay = 0`) dan `AmbientLight` (`intensity` default `0.45`) dengan kontrol slider langsung | `src/scene/createLights.js` (`createLights`, `setSunIntensity`, `setAmbientIntensity`) |
| Animasi | Loop `requestAnimationFrame` dengan pembatasan `delta <= 0.05` detik untuk revolusi orbit, rotasi sumbu, rotasi awan, rotasi sabuk asteroid, `uTime` shader, dan transisi kamera/skala | `src/main.js` (`animate`), `src/scene/createSolarSystem.js` (`update`), `src/scene/createParticles.js` (`update`) |
| Interaksi | Raycasting klik/hover pada `HitSphere` dengan ambang drag `5 px`, pintasan keyboard, serta kontrol DOM HUD (*slider*, *switch*, *bottom sheet* seluler) | `src/interactions/raycaster.js` (`setupRaycaster`), `src/interactions/keyboard.js` (`setupKeyboard`), `src/interactions/uiController.js` (`initUI`) |
| Bonus: Particle System | `2.500` partikel bintang acak pada bola radius `180–350` dan `1.200` partikel sabuk asteroid pada radius `26–30` memakai `THREE.Points` dan `BufferGeometry` | `src/scene/createParticles.js` (`createParticles`, `createStarfield`, `createAsteroidBelt`) |
| Bonus: Shader Programming | Vertex & Fragment GLSL untuk plasma Matahari (`fbm` 3D + aliran UV + Fresnel), glow korona Matahari (`BackSide` aditif), atmosfer Fresnel Bumi, serta injeksi *nightmap* Bumi | `src/shaders/sunShader.js` (`createSunMaterial`, `createSunGlowMaterial`, `createAtmosphereMaterial`), `src/scene/createSolarSystem.js` |

## Kontrol

### Mouse & Sentuh
- **Seret kiri / 1 jari:** Memutar kamera mengelilingi target (`OrbitControls`).
- **Seret kanan / 2 jari:** Menggeser titik target kamera (*pan*).
- **Scroll / cubit:** Memperbesar atau memperkecil jarak kamera.
- **Klik / ketuk objek:** Memilih benda langit via Raycasting (gerakan pointer `> 5 px` dianggap drag kamera).
- **Usap ke bawah (layar `< 640px`):** Menutup Info Card atau *bottom sheet* Pengaturan saat posisi scroll di atas.

### Keyboard

Tabel berikut dipetakan langsung dari `src/interactions/keyboard.js` (pintasan otomatis nonaktif saat fokus berada pada elemen input/slider atau saat modal Panduan terbuka, kecuali `Esc`):

| Tombol | Aksi | Tombol | Aksi |
| --- | --- | --- | --- |
| `Space` | Putar / Jeda simulasi | `R` | Reset kamera ke `Overview` |
| `0` | Fokus ke Matahari | `T` | Kamera `Tampak Atas` |
| `1` | Fokus ke Merkurius | `S` | Kamera `Tampak Samping` |
| `2` | Fokus ke Venus | `ArrowLeft` | Pilih objek sebelumnya |
| `3` | Fokus ke Bumi | `ArrowRight` | Pilih objek berikutnya |
| `4` | Fokus ke Mars | `O` | Tampilkan / sembunyikan garis orbit |
| `5` | Fokus ke Jupiter | `L` | Tampilkan / sembunyikan label 3D |
| `6` | Fokus ke Saturnus | `B` | Tampilkan / sembunyikan sabuk asteroid |
| `7` | Fokus ke Bulan | `P` | Buka / tutup popover Pengaturan |
| `8` | Fokus ke Uranus | `H` / `?` | Buka / tutup modal Panduan |
| `9` | Fokus ke Neptunus | `Esc` | Tutup modal, popover Pengaturan, atau lepas pilihan objek |

### Kontrol UI

| Kontrol | Lokasi | Rentang / Opsi | Nilai Default |
| --- | --- | --- | --- |
| Tombol Putar / Jeda | Dock bawah | Toggle status `playing` | Putar (`true`, atau Jeda jika `prefers-reduced-motion`) |
| Tombol `Reset (R)` | Dock bawah / Info Card / Pengaturan seluler | Kembali ke `Overview` | `Overview` |
| Preset Sudut Kamera | Bar atas (atau Pengaturan pada `< 640px`) | `Overview`, `Tampak Atas`, `Tampak Samping` | `Overview` |
| Slider `Kecepatan` | Dock bawah | `0` – `5` (step `0.1`) | `1.0x` |
| Slider `Skala` / `Skala Planet` | Dock bawah (atau Pengaturan pada `< 640px`) | `0.5` – `1.5` (step `0.05`) | `1.00x` |
| Slider `Cahaya Matahari` | Popover Pengaturan | `0` – `5` (step `0.1`) | `2.5` |
| Slider `Ambient` | Popover Pengaturan | `0` – `1.5` (step `0.05`) | `0.45` |
| Switch `Garis Orbit (O)` | Popover Pengaturan | Aktif / Nonaktif | Aktif (`checked`) |
| Switch `Label 3D (L)` | Popover Pengaturan | Aktif / Nonaktif | Aktif (`checked`) |
| Switch `Sabuk Asteroid (B)` | Popover Pengaturan | Aktif / Nonaktif | Aktif (`checked`) |

## Instalasi & Menjalankan

### Prasyarat
- **Node.js:** `Node.js 18+` *(TODO: konfirmasi versi minimum tim; `package.json` belum mencantumkan field `"engines"`, proyek ini diverifikasi berjalan pada Node `v24.14.1` dan Vite `8.4.4`)*.
- **npm** (terpasang bersama Node.js) dan browser desktop/seluler modern dengan dukungan WebGL.

### Perintah

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan server pengembangan lokal
npm run dev

# 3. Bangun bundle produksi ke folder dist/
npm run build

# 4. Pratinjau hasil build produksi secara lokal
npm run preview
```

## Struktur Proyek

```text
.
├── .gitignore                        # Mengecualikan node_modules, dist, dan file sistem OS
├── index.html                        # Kerangka HTML, HUD glassmorphism, popover Pengaturan, dan modal Panduan
├── package.json                      # Konfigurasi modul ESM, skrip Vite, serta versi eksak three & vite
├── package-lock.json                 # Pengunci pohon dependensi npm
├── README.md                         # Dokumentasi utama proyek
├── vite.config.js                    # Konfigurasi Vite (base: './')
├── anti-slop/                        # Catatan audit UI (Mode After)
│   ├── audit-001-2026-12-17.md       # Laporan audit tahap konsol observatorium
│   ├── audit-002-2026-12-17.md       # Laporan audit tahap redesain glassmorphism
│   └── followup-002-2026-12-17.md    # Laporan perbaikan temuan audit #9-#13
├── docs/                             # Dokumentasi perencanaan, desain, uji, dan tangkapan layar
│   ├── DESIGN.md                     # Dokumen desain sistem dan parameter visual
│   ├── PRD.md                        # Product Requirements Document
│   ├── TEST_CHECKLIST.md             # Daftar uji kriteria penerimaan (AC-01..AC-12)
│   └── screenshots/                  # Tangkapan layar aplikasi untuk README
│       ├── info-card.png             # Tangkapan layar fokus Bumi dan Info Card (1440x900)
│       ├── mobile.png                # Tangkapan layar tata letak seluler (390x844)
│       └── overview.png              # Tangkapan layar overview tata surya (1440x900)
├── public/
│   └── textures/                     # Aset tekstur planet, cincin Saturnus, dan kubah Bima Sakti
│       ├── .gitkeep                  # Penanda direktori tekstur
│       ├── earth_clouds.jpg          # Peta awan Bumi (alphaMap)
│       ├── earth_daymap.jpg          # Peta permukaan Bumi sisi siang
│       ├── earth_nightmap.jpg        # Peta lampu kota Bumi sisi malam
│       ├── earth_normal_map.tif      # Normal map relief permukaan Bumi
│       ├── earth_specular_map.tif    # Specular map pantulan lautan Bumi
│       ├── jupiter.jpg               # Tekstur pita atmosfer Jupiter
│       ├── mars.jpg                  # Tekstur permukaan Mars
│       ├── mercury.jpg               # Tekstur kawah Merkurius
│       ├── moon.jpg                  # Tekstur permukaan Bulan
│       ├── saturn.jpg                # Tekstur permukaan Saturnus
│       ├── saturn_ring_alpha.png     # Tekstur cincin Saturnus dengan kanal alfa
│       ├── stars_milky_way.jpg       # Tekstur kubah langit Bima Sakti
│       ├── sun.jpg                   # Tekstur granulasi Matahari untuk shader GLSL
│       ├── uranus.jpg                # Tekstur atmosfer Uranus
│       ├── venus.jpg                 # Tekstur permukaan Venus
│       └── venus_atmosphere.jpg      # Tekstur lapisan atmosfer Venus
└── src/
    ├── main.js                       # Titik masuk, state global, render loop, camera follow, dan orkestrasi modul
    ├── style.css                     # Desain glassmorphism, token CSS, label 3D, dan breakpoint responsif
    ├── data/
    │   └── planetsData.js            # Konstanta SPEED_FACTOR, SCALE_LIMITS, PARTICLE_CONFIG, dan CELESTIAL_BODIES
    ├── interactions/
    │   ├── keyboard.js               # Pengendali pintasan keyboard dan pengecualian saat fokus di input
    │   ├── raycaster.js              # Deteksi klik dan hover objek 3D pada HitSphere
    │   └── uiController.js           # Binding kontrol DOM, Info Card 10 Hz, popover, modal, dan thumbnail bola 3D
    ├── scene/
    │   ├── createLights.js           # Setup PointLight Matahari dan AmbientLight ruang angkasa
    │   ├── createParticles.js        # Pembuatan Starfield, AsteroidBelt, dan kubah MilkyWayDome
    │   ├── createScene.js            # Setup Scene, PerspectiveCamera dinamis, WebGLRenderer, CSS2DRenderer, OrbitControls
    │   └── createSolarSystem.js      # Pembangun Scene Graph benda langit, material/shader, cincin, dan culling label 3D
    ├── shaders/
    │   └── sunShader.js              # Shader GLSL Matahari, glow korona Matahari, dan atmosfer Fresnel Bumi
    └── utils/
        └── textureGenerator.js       # Generator tekstur prosedural fallback, loader tekstur, dan dekoder TIFF deflate
```

## Arsitektur Singkat

Aplikasi tidak memakai framework state eksternal; seluruh status simulasi disimpan dalam satu objek `state` di `src/main.js`. Masukan dari pengguna (`raycaster.js`, `keyboard.js`, dan `uiController.js`) memperbarui `state` atau memanggil fungsi kendali kamera (`selectObject`, `setCameraPreset`, `resetCamera`), lalu loop `requestAnimationFrame` (`animate()`) di `src/main.js` membaca `state` untuk memajukan sudut orbit/rotasi, melakukan *lerp* skala dan posisi kamera, merender adegan WebGL, menyaring tumpang tindih label CSS2D, serta menyegarkan telemetri Info Card tiap `100 ms`.

```text
THREE.Scene
├── MilkyWayDome (Mesh BackSide, stars_milky_way.jpg)
├── Starfield (Points, 2500 bintang)
├── AsteroidBelt (Points, 1200 partikel, radius 26-30)
├── PointLight [0, 0, 0] + AmbientLight
├── SunGroup
│   ├── SunMesh (ShaderMaterial uTime + sun.jpg)
│   ├── SunGlowMesh (BackSide Additive Fresnel)
│   ├── HitSphere (tak terlihat, target Raycaster)
│   └── CSS2DObject (label "Matahari")
└── PlanetsRoot
    └── <Planet>OrbitGroup (pivot [0, 0, 0], tidak diskalakan)
        ├── OrbitLine (LineLoop)
        └── <Planet>SystemGroup (posisi [r·cosθ, 0, r·sinθ], diskalakan slider)
            ├── HitSphere (radius = max(1.6 × radius, 0.9))
            ├── CSS2DObject (label nama)
            ├── TiltGroup (rotation.z = kemiringan sumbu)
            │   ├── PlanetMesh (rotation.y += rotSpeed)
            │   ├── CloudMesh / AtmoMesh (khusus Bumi & Venus)
            │   ├── AtmosphereMesh (khusus Bumi, Fresnel)
            │   └── SaturnRingMesh (khusus Saturnus, RingGeometry radial UV)
            └── (anak Bumi) BulanOrbitGroup
                ├── OrbitLine
                └── BulanSystemGroup -> HitSphere + TiltGroup (Bulan) + Label
```

## Keputusan Desain Penting

- **Skala visual non-linear & batas skala `0.50x–1.50x`:** Ukuran planet, jarak orbit, dan kecepatan revolusi (dikalikan `SPEED_FACTOR = 0.2`) tidak memakai perbandingan astronomi nyata agar seluruh planet mudah diamati dan diklik; skala maksimal dibatasi `1.50x` untuk mencegah planet bersebelahan saling menembus saat konjungsi.
- **Penskalaan pada `SystemGroup`:** Slider skala mengubah skala `<Planet>SystemGroup` (bukan `OrbitGroup` atau mesh tunggal), sehingga jarak orbit tetap sedangkan Bulan dan cincin Saturnus ikut membesar secara proporsional bersama planet induknya.
- **Raycasting via `HitSphere` tak terlihat:** Objek kecil seperti Merkurius (`0.45 u`) dan Bulan (`0.26 u`) diberi bola target `max(1.6 × radius, 0.9)` agar tetap mudah diklik, sekaligus membedakan klik vs drag dengan ambang geser `5 px`.
- **Dekoder TIFF `DecompressionStream` & *day/night shader* Bumi:** File `earth_normal_map.tif` dan `earth_specular_map.tif` berukuran 8K dengan kompresi `adobe_deflate` + *predictor* `2` didekode per strip menggunakan `UTIF.decode` dan `DecompressionStream('deflate')` serta di-*downsample* ke lebar `2048 px` di `src/utils/textureGenerator.js`, lalu dipadukan dengan `earth_nightmap.jpg` melalui `onBeforeCompile` pada `MeshPhongMaterial` Bumi.
- **Fallback tekstur prosedural otomatis:** Bila tekstur file di `public/textures/` gagal dimuat atau belum tersedia (seperti `neptune.jpg` yang belum ada di folder tersebut), `loadBodyTexture()` langsung menyediakan tekstur Canvas prosedural dari `createProceduralTexture()`.
- **Culling dan prioritas label CSS2D:** `updateLabels()` di `src/scene/createSolarSystem.js` menurunkan opasitas label sesuai jarak kamera, menyembunyikan label Bulan kecuali Bumi/Bulan dipilih atau kamera berjarak `< 25` dari Bumi, dan menyembunyikan label berprioritas lebih rendah bila jaraknya `< 40 px` atau kotak labelnya bertumpuk.

## Sumber Aset & Kredit

### Tekstur (`public/textures/`)

Sumber pasti dan lisensi per berkas masih perlu diverifikasi oleh tim *(catatan di `index.html` dan `README` sebelumnya merujuk pada Solar System Scope dengan lisensi CC0 / Public Domain)*.

| File Tekstur | Sumber (URL) | Lisensi |
| --- | --- | --- |
| `public/textures/sun.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/mercury.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/venus.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/venus_atmosphere.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/earth_daymap.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/earth_nightmap.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/earth_normal_map.tif` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/earth_specular_map.tif` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/earth_clouds.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/moon.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/mars.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/jupiter.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/saturn.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/saturn_ring_alpha.png` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/uranus.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |
| `public/textures/stars_milky_way.jpg` | TODO: verifikasi URL sumber (indikasi awal: Solar System Scope) | TODO: verifikasi |

### Pustaka & Font Pihak Ketiga

| Pustaka / Komponen | Versi | Lisensi | Keterangan |
| --- | --- | --- | --- |
| `three` (termasuk `OrbitControls`, `CSS2DRenderer`, `TIFFLoader`, `UTIF`) | `0.187.0` | MIT (`node_modules/three/LICENSE`) | Mesin rendering WebGL 3D |
| `vite` | `8.4.4` | MIT (`node_modules/vite/LICENSE.md`) | Server pengembangan dan bundler |
| Tipografi UI (`Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`) | Bawaan sistem | Sistem operasi pengguna | Tidak memuat font eksternal dari CDN |

## Penggunaan AI

AI generatif digunakan sebagai alat bantu selama pengembangan proyek ini. Seluruh anggota kelompok memahami dan telah meninjau seluruh kode yang digunakan dalam repositori ini.

- **Alat yang dipakai:** TODO: isi nama alat AI yang digunakan oleh tim (misalnya Gemini / ChatGPT / GitHub Copilot).
- **Bagian yang dibantu:** TODO: lengkapi rincian spesifik bagian yang dibantu (misalnya perancangan struktur modul awal, penulisan shader GLSL Matahari dan injeksi *nightmap* Bumi, dekoder TIFF, serta perapian tata letak CSS responsif dan audit aksesibilitas).

## Pembagian Tugas Tim

| Nama | NRP | Modul / File yang Dipegang |
| --- | --- | --- |
| TODO: Anggota 1 | TODO | TODO (saran desain: `src/main.js`, `src/scene/createScene.js`, `src/scene/createLights.js`, `src/shaders/sunShader.js`, `vite.config.js`) |
| TODO: Anggota 2 | TODO | TODO (saran desain: `src/data/planetsData.js`, `src/scene/createSolarSystem.js`, `src/scene/createParticles.js`, `src/utils/textureGenerator.js`, `public/textures/`) |
| TODO: Anggota 3 | TODO | TODO (saran desain: `src/interactions/raycaster.js`, `src/interactions/keyboard.js`, `src/interactions/uiController.js`, `index.html`, `src/style.css`, `docs/`) |

## Pengujian

Pengujian fungsional dan visual dilakukan melalui build produksi Vite serta pengecekan manual pada browser di ukuran layar desktop (`1440x900`), tablet (`820x1180`), dan seluler (`390x844`), mencakup pemuatan seluruh tekstur, kontrol mouse/sentuh, pintasan keyboard, Info Card, popover/bottom sheet Pengaturan, serta modal Panduan. Daftar kriteria penerimaan lengkap tersedia di [docs/TEST_CHECKLIST.md](docs/TEST_CHECKLIST.md) (saat ini baru `AC-01` yang ditandai selesai; butir `AC-02`–`AC-12` masih perlu dicentang tim setelah uji akhir pada perangkat target).

## Batasan & Pengembangan Lanjutan

- `neptune.jpg` belum tersedia di `public/textures/`, sehingga Neptunus saat ini dirender memakai tekstur Canvas prosedural dari `src/utils/textureGenerator.js`.
- Skala radius, jarak orbit, dan kecepatan revolusi bersifat edukatif dan tidak merepresentasikan skala astronomi nyata.
- Bayangan antar-objek (`castShadow` / `receiveShadow`) tidak diaktifkan demi menjaga performa pada GPU terintegrasi.
- Belum tersedia objek sabuk Kuiper/Pluto, dukungan WebXR/VR, maupun efek audio.

## Lisensi

- **Kode sumber:** TODO: pilih lisensi (belum terdapat berkas `LICENSE` pada repositori ini).
- **Aset tekstur:** Merujuk pada tabel [Sumber Aset & Kredit](#sumber-aset--kredit) di atas.

## Dokumen Terkait

- [Product Requirements Document (PRD)](docs/PRD.md)
- [System & Visual Design Document](docs/DESIGN.md)
- [Test Checklist](docs/TEST_CHECKLIST.md)
