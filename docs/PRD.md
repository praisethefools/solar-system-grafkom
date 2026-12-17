# Product Requirements Document (PRD)
## Solar System Explorer 3D (Three.js)

**Institusi:** Institut Teknologi Sepuluh Nopember (ITS) — Departemen Teknik Informatika  
**Platform:** Web (`Three.js 0.187.0` + `Vite 8.4.4` + Vanilla JavaScript)  
**Tim:** 3 mahasiswa (daftar anggota di `README.md`)  
**Status dokumen:** Tersinkronisasi dengan implementasi kode aktual di `main`.

---

## 1. Latar Belakang & Tujuan
Simulasi interaktif Tata Surya 3D berbasis web untuk memvisualisasikan konsep Grafika Komputer: pemodelan objek 3D, transformasi geometris, pencahayaan, material & tekstur, kamera/navigasi, animasi, dan interaksi pengguna.

Tujuan:
1. Memenuhi 100% persyaratan minimum dan kompleksitas proyek.
2. Menyajikan UI *floating glassmorphism* yang ringan, responsif (desktop, tablet, dan seluler), serta informatif dengan kode modular yang dapat dijelaskan seluruh anggota tim.
3. Mengerjakan 2 fitur bonus (**Particle System** dan **Shader Programming**) secara modular.

## 2. Scope Aktual

### 2.1 Termasuk (In Scope)
| # | Objek | Catatan |
|---|-------|---------|
| 1 | Matahari | Custom GLSL shader (`uTime` + `sun.jpg`) + glow Fresnel |
| 2 | Merkurius | Tekstur kawah `mercury.jpg` |
| 3 | Venus | Rotasi *retrograde* + lapisan atmosfer `venus_atmosphere.jpg` |
| 4 | Bumi | `earth_daymap.jpg`, `earth_nightmap.jpg`, `earth_normal_map.tif`, `earth_specular_map.tif`, awan `earth_clouds.jpg`, dan atmosfer Fresnel |
| 5 | Bulan | Mengorbit Bumi (`BulanOrbitGroup`), dapat difokuskan |
| 6 | Mars | Tekstur `mars.jpg` |
| 7 | Jupiter | Tekstur `jupiter.jpg` |
| 8 | Saturnus | Tekstur `saturn.jpg` |
| 9 | Cincin Saturnus | `RingGeometry` dengan UV radial, `saturn_ring_alpha.png`, `DoubleSide` |
| 10 | Uranus | Kemiringan sumbu `97.8°`, tekstur `uranus.jpg` |
| 11 | Neptunus | Planet terluar (`64 u`), tekstur `neptune.jpg` |
| 12 | Sabuk Asteroid | `1.200` partikel (`THREE.Points`, radius `26–30`) |
| 13 | Starfield & Kubah Bima Sakti | `2.500` partikel bintang + `MilkyWayDome` (`stars_milky_way.jpg`) |
| + | Garis orbit | Satu `LineLoop` per planet + Bulan (tidak dihitung sebagai objek tersendiri) |

**Total: 13 objek berbeda** (syarat minimum: 5).

### 2.2 Tidak Termasuk (Out of Scope)
- Pluto dan objek sabuk Kuiper *(stretch)*
- Skala astronomi asli (memakai skala visual edukatif)
- Audio, bayangan antarplanet (`castShadow` / `receiveShadow`), dan mode VR

## 3. Pemetaan Persyaratan Wajib

### A. Unsur Grafika Komputer
| No | Unsur | Implementasi | File utama |
|----|-------|--------------|-----------|
| 1 | Objek 3D | 13 objek di §2.1 + garis orbit | `createSolarSystem.js`, `createParticles.js` |
| 2 | Transformasi | **Translation**: orbit `x = r·cosθ, z = r·sinθ` pada `SystemGroup`; **Rotation**: rotasi sumbu + *axial tilt* pada `TiltGroup` + rotasi Bulan & awan; **Scaling**: slider skala `0.50x–1.50x` pada `SystemGroup` | `createSolarSystem.js`, `main.js` |
| 3 | Kamera & Navigasi | `OrbitControls`, jarak *overview* dinamis (`computeOverviewDistance`), 3 preset kamera (`Overview`, `Tampak Atas`, `Tampak Samping`), transisi *lerp*, dan *camera follow* | `createScene.js`, `main.js` |
| 4 | Material & Tekstur | `MeshStandardMaterial`, `MeshPhongMaterial` + `onBeforeCompile` (*day/night*, `normalMap`, `specularMap` Bumi), `ShaderMaterial` Matahari/atmosfer, dekoder TIFF, transparansi cincin & orbit, dan fallback prosedural | `createSolarSystem.js`, `textureGenerator.js` |
| 5 | Pencahayaan | `PointLight` di `[0, 0, 0]` (`2.5`, `decay = 0`) + `AmbientLight` (`0.45`) dengan slider intensitas | `createLights.js` |
| 6 | Animasi | Revolusi, rotasi sumbu, awan/atmosfer, Bulan, sabuk asteroid, `uTime` shader, dan transisi kamera/skala di `requestAnimationFrame` | `main.js` |
| 7 | Interaksi | Pointer mouse & sentuh (drag/zoom/pan/klik raycast, usap tutup *bottom sheet*), keyboard (`0–9`, panah, preset, toggle), dan panel UI responsif | `raycaster.js`, `keyboard.js`, `uiController.js` |

### B. Kompleksitas Proyek
| Syarat | Minimum | Implementasi |
|--------|---------|--------------|
| Aset objek berbeda | 5 | 13 |
| Jenis interaksi | 2 | 3 (pointer mouse/sentuh, keyboard, UI) |
| Animasi | 1 | 6 jenis (revolusi, rotasi, awan, Bulan, asteroid, kamera) + shader plasma |
| Jenis pencahayaan | 2 | 2 (`PointLight` + `AmbientLight`) + kontrol intensitas di popover Pengaturan |
| UI informatif | Ada | Info Card (`10 Hz`), chip status, thumbnail bola bertekstur, FPS counter |
| Bantuan | Ada | Modal Panduan (`?`/`H`) berisi kontrol mouse/sentuh, shortcut, konsep grafika, kredit tekstur, dan penggunaan AI |

## 4. Fitur Bonus
1. **Particle System** — Starfield (`2.500` partikel `THREE.Points`) dan Asteroid Belt (`1.200` partikel `THREE.Points`, berotasi perlahan).
2. **Shader Programming** — Custom GLSL shader Matahari (`fbm` 3D + aliran UV + Fresnel), *glow* korona aditif, atmosfer Fresnel Bumi, dan injeksi shader *day/night* Bumi (`onBeforeCompile`).

## 5. Kebutuhan Fungsional

### 5.1 Simulasi
- **F-01** Putar/Jeda (`Space`): waktu simulasi berhenti (termasuk jeda otomatis bila `prefers-reduced-motion: reduce`), kamera tetap dapat digerakkan.
- **F-02** Slider kecepatan `0.0x–5.0x` (default `1.0x`).
- **F-03** Slider skala planet `0.50x–1.50x` (default `1.00x`). Batas `1.50x` dipilih agar objek bersebelahan tidak saling bertabrakan saat konjungsi (lihat `DESIGN.md` §3.2).
- **F-04** Toggle garis orbit (`O`), label nama 3D (`L`), dan sabuk asteroid (`B`) di dalam popover/sheet Pengaturan (`P`).
- **F-05** Slider intensitas `Cahaya Matahari` (`0–5`) dan `Ambient` (`0–1.5`) di dalam popover Pengaturan.
- **F-06** FPS counter di pojok kanan atas desktop/tablet (tersembunyi pada `< 640px` agar ruang kanvas lega).

### 5.2 Pemilihan & Kamera
- **F-07** Klik/ketuk objek di canvas (`HitSphere` raycast), pilih dari daftar objek kiri (atau *chip* horizontal pada `< 640px`), atau tombol angka `0–9` dan panah kiri/kanan.
- **F-08** *Camera follow*: kamera ikut bergeser bersama pergerakan dunia objek terpilih, pengguna tetap bebas memutar dan zoom.
- **F-09** Info Card kanan (desktop/tablet) atau *bottom sheet* (seluler `< 640px`) muncul saat objek terpilih.
- **F-10** Tiga preset sudut kamera: `Overview` (`R`), `Tampak Atas` (`T`), dan `Tampak Samping` (`S`); `Esc` menutup modal, popover, atau membatalkan pilihan.

### 5.3 Peta Shortcut Final
| Tombol | Aksi | Tombol | Aksi |
|--------|------|--------|------|
| `Space` | Putar / Jeda simulasi | `R` | Reset kamera ke `Overview` |
| `0` | Fokus ke Matahari | `T` | Kamera `Tampak Atas` |
| `1` | Fokus ke Merkurius | `S` | Kamera `Tampak Samping` |
| `2` | Fokus ke Venus | `ArrowLeft` | Pilih objek sebelumnya |
| `3` | Fokus ke Bumi | `ArrowRight` | Pilih objek berikutnya |
| `4` | Fokus ke Mars | `O` | Toggle garis orbit |
| `5` | Fokus ke Jupiter | `L` | Toggle label 3D |
| `6` | Fokus ke Saturnus | `B` | Toggle sabuk asteroid |
| `7` | Fokus ke Bulan | `P` | Buka / tutup Pengaturan |
| `8` | Fokus ke Uranus | `H` / `?` | Buka / tutup Panduan |
| `9` | Fokus ke Neptunus | `Esc` | Tutup dialog/popover / lepas pilihan |

### 5.4 Info Card (isi)
Thumbnail bola bertekstur, nama, jenis objek, radius visual (`u`), jarak orbit (`u`), periode orbit nyata (`hari`), kemiringan sumbu (`°`), 2 catatan singkat, serta nilai transformasi *real-time* (`Orbit °`, `Rotasi °`, `Skala` atau `Cahaya` untuk Matahari) diperbarui `10 Hz` beserta tombol `Reset Kamera (R)`.

### 5.5 Modal Panduan
Kontrol mouse & sentuh, tabel shortcut lengkap, ringkasan konsep grafika & catatan skala visual edukatif, kredit tekstur (`Solar System Scope — CC BY 4.0`), dan pernyataan penggunaan AI.

## 6. Kebutuhan Non-Fungsional & Akademik
1. **Performa:** ≥ 55 FPS rata-rata pada browser modern (desktop/laptop) dengan pembatasan *pixel ratio* (`min(dpr, 2)`), *downsampling* TIFF 8K ke `2048 px`, dan pembatasan `backdrop-filter` maksimal pada 2 panel HUD.
2. **Keterbacaan kode:** modular per tanggung jawab (`data`, `scene`, `shaders`, `utils`, `interactions`) dengan komentar singkat pada rumus transformasi, raycasting, shader, dan aturan *culling* label.
3. **Lisensi aset:** seluruh berkas tekstur dari Solar System Scope (`CC BY 4.0`) dicantumkan di aplikasi (`index.html`) dan `README.md`.
4. **Ketahanan:** aplikasi tetap berjalan bila berkas tekstur gagal dimuat berkat fallback tekstur Canvas prosedural otomatis.
5. **Kesiapan presentasi & responsivitas:** mendukung layar desktop (`>= 1024px`), tablet (`640–1023px`), dan seluler (`< 640px`) tanpa *horizontal overflow*.

## 7. Acceptance Criteria (Terukur)
| ID | Kriteria | Cara Uji |
|----|----------|----------|
| AC-01 | Seluruh 13 objek (termasuk Uranus & Neptunus) tampil dan bergerak/berputar sesuai tabel data | Visual |
| AC-02 | Klik planet -> kamera mulai berpindah < 100 ms dan Info Card muncul | Visual + stopwatch |
| AC-03 | Saat follow, planet tetap berada di tengah layar ±10% selama 30 detik pada kecepatan 1x | Visual |
| AC-04 | Pause menghentikan orbit & rotasi, tetapi `OrbitControls` tetap responsif | Manual |
| AC-05 | Skala `0.50x–1.50x` tanpa objek saling tembus pada semua posisi orbit (uji 5x selama 2 menit) | Visual |
| AC-06 | Slider intensitas cahaya mengubah sisi siang/malam planet secara langsung | Visual |
| AC-07 | Semua shortcut di §5.3 berfungsi; tidak aktif saat fokus di input slider | Manual |
| AC-08 | Matikan jaringan/hapus folder `public/textures/` -> app tetap tampil dengan tekstur prosedural | Manual |
| AC-09 | FPS >= 55 rata-rata pada laptop uji, dengan seluruh toggle aktif | FPS counter |
| AC-10 | Resize jendela & tab di-background 30 detik tidak merusak simulasi (tidak ada lompatan) | Manual |
| AC-11 | Modal Panduan memuat kredit tekstur (`CC BY 4.0`) dan pernyataan penggunaan AI | Manual |
| AC-12 | `npm run build` sukses dan hasil build berjalan di URL deploy | Manual |

## 8. Deliverables
| Luaran | Isi |
|--------|-----|
| GitHub Repository | Source code, `README.md`, `docs/PRD.md`, `docs/DESIGN.md`, `docs/TEST_CHECKLIST.md`, `docs/screenshots/` |
| Presentasi (15 menit) | Latar belakang, kebutuhan, desain, implementasi grafika, demo live, tanya-jawab |
| Video Demonstrasi | Kamera, klik planet, pencahayaan, skala, partikel/shader, bantuan |
| URL Deploy | GitHub Pages / Vercel *(diisi di `README.md` setelah deploy)* |

## 9. Stretch Goals
Pluto & sabuk Kuiper, bayangan cincin Saturnus, grid/ruler jarak, mode perbandingan skala astronomi nyata, dan audio/WebXR.
