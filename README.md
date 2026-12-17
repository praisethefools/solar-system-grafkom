# Solar System Explorer 3D

Aplikasi simulasi tata surya 3D interaktif berbasis **Three.js** dan **Vite** untuk Final Project mata kuliah Grafika Komputer, Departemen Teknik Informatika, Institut Teknologi Sepuluh Nopember (ITS).

## Cara Menjalankan

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
npm run preview
```

## Struktur Proyek

```text
├── index.html
├── package.json
├── vite.config.js
├── docs/
│   ├── PRD.md
│   ├── DESIGN.md
│   └── TEST_CHECKLIST.md
├── public/textures/            # Opsional: file tekstur planet CC0 (.jpg / .png)
└── src/
    ├── main.js                 # Bootstrap scene, render loop, camera follow, state global
    ├── style.css               # Styling HUD dan modal bantuan
    ├── data/planetsData.js     # Parameter final benda langit dan fakta singkat
    ├── shaders/sunShader.js    # Custom GLSL shader Matahari, glow Fresnel, atmosfer Bumi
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

## Fitur Utama

- **13 objek 3D berbeda:** Matahari (GLSL shader + glow Fresnel), Merkurius, Venus (+ atmosfer), Bumi (+ awan & atmosfer Fresnel), Bulan, Mars, Jupiter, Saturnus, Cincin Saturnus (UV radial remap), Uranus (kemiringan sumbu 97,8 derajat), Neptunus (tekstur prosedural biru metana), Starfield (2.500 partikel + kubah Bima Sakti), dan Sabuk Asteroid (1.200 partikel).
- **Transformasi:** revolusi orbit (`x = r*cos(theta)`, `z = r*sin(theta)`), rotasi sumbu dan axial tilt pada `TiltGroup`, serta slider skala `0.5x-1.5x` pada `SystemGroup`.
- **Pencahayaan:** `PointLight` di pusat Matahari dan `AmbientLight` pengisi ruang angkasa dengan slider intensitas langsung.
- **Interaksi & Navigasi:** `OrbitControls`, preset kamera dinamis (`Overview`, `Tampak Atas`, `Tampak Samping`), raycasting klik objek melalui `HitSphere`, pintasan keyboard (`Space`, `0-9`, `R`, `O`, `L`, `B`, `H`, `Esc`), dan HUD glassmorphism mengambang responsif.

## Sumber Aset & Penggunaan AI

- **Tekstur:** Solar System Scope (CC0 / Public Domain) di `public/textures/` (`sun.jpg`, `mercury.jpg`, `venus.jpg`, `venus_atmosphere.jpg`, `earth_daymap.jpg`, `earth_nightmap.jpg`, `earth_normal_map.tif`, `earth_specular_map.tif`, `earth_clouds.jpg`, `mars.jpg`, `jupiter.jpg`, `saturn.jpg`, `saturn_ring_alpha.png`, `uranus.jpg`, `moon.jpg`, `stars_milky_way.jpg`), dilengkapi generator tekstur prosedural internal (`src/utils/textureGenerator.js`) sebagai fallback otomatis.
- **Penggunaan AI:** AI generatif digunakan sebagai alat bantu dalam penyusunan kode modular, shader GLSL, dan perapian UI. Seluruh anggota kelompok memahami dan siap menjelaskan alur kode serta konsep grafika yang diterapkan.
