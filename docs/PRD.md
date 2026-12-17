# Product Requirements Document (PRD) v2
## Solar System Explorer 3D (Three.js)

**Institusi:** Institut Teknologi Sepuluh Nopember (ITS) — Departemen Teknik Informatika
**Platform:** Web (`Three.js` + `Vite` + Vanilla JavaScript)
**Tim:** 3 mahasiswa (cadangan 2 orang: lihat DESIGN.md §9)
**Status dokumen:** v2 — semua keputusan di bawah bersifat **final** kecuali ditandai *(stretch)*.

---

## 1. Latar Belakang & Tujuan
Simulasi interaktif Tata Surya 3D berbasis web untuk memvisualisasikan konsep Grafika Komputer: pemodelan objek 3D, transformasi geometris, pencahayaan, material & tekstur, kamera/navigasi, animasi, dan interaksi pengguna.

Tujuan:
1. Memenuhi 100% persyaratan minimum dan kompleksitas proyek.
2. UI sederhana, ringan, informatif; seluruh kode bisa dijelaskan oleh semua anggota.
3. Mengerjakan 2 fitur bonus (**Particle System** dan **Shader Programming**) secara modular.

## 2. Scope Final

### 2.1 Termasuk (In Scope)
| # | Objek | Catatan |
|---|-------|---------|
| 1 | Matahari | Custom GLSL shader + glow Fresnel |
| 2 | Merkurius | |
| 3 | Venus | Rotasi retrograde |
| 4 | Bumi | Atmosfer Fresnel (opsional) |
| 5 | Bulan | Mengorbit Bumi, bisa difokuskan |
| 6 | Mars | |
| 7 | Jupiter | |
| 8 | Saturnus | |
| 9 | Cincin Saturnus | Transparan, DoubleSide |
| 10 | Uranus | Kemiringan sumbu 97.8° |
| 11 | Neptunus | Planet terluar (`64 u`) |
| 12 | Sabuk Asteroid | 1.200 partikel |
| 13 | Starfield | 2.500 partikel + latar Bima Sakti |
| + | Garis orbit | Satu `LineLoop` per planet + Bulan (bukan dihitung objek) |

**Total: 13 objek berbeda** (syarat minimum: 5).

### 2.2 Tidak Termasuk (Out of Scope)
- Pluto / objek sabuk Kuiper *(stretch)*
- Skala astronomi asli (memakai skala visual edukatif)
- Dukungan layar sentuh/mobile (target: desktop)
- Audio, bayangan antarplanet *(toggle opsional)*, mode VR

## 3. Pemetaan Persyaratan Wajib

### A. Unsur Grafika Komputer
| No | Unsur | Implementasi | File utama |
|----|-------|--------------|-----------|
| 1 | Objek 3D | 11 objek di §2.1 + garis orbit | `createSolarSystem.js`, `createParticles.js` |
| 2 | Transformasi | **Translation**: orbit `x = r·cosθ, z = r·sinθ`; **Rotation**: rotasi sumbu + axial tilt + Bulan; **Scaling**: slider skala planet 0.5×–1.5× | `createSolarSystem.js`, `main.js` |
| 3 | Kamera & Navigasi | `OrbitControls`, camera follow, transisi halus, Reset (`R`) | `createScene.js`, `main.js` |
| 4 | Material & Tekstur | `MeshStandardMaterial` + tekstur; `ShaderMaterial` Matahari; transparansi cincin & orbit | `createSolarSystem.js`, `textureGenerator.js` |
| 5 | Pencahayaan | `PointLight` (Matahari) + `AmbientLight`; slider intensitas | `createLights.js` |
| 6 | Animasi | Revolusi, rotasi, Bulan, sabuk asteroid, transisi kamera di `requestAnimationFrame` | `main.js` |
| 7 | Interaksi | Mouse (drag/zoom/pan/klik raycast), keyboard, panel UI | `raycaster.js`, `keyboard.js`, `uiController.js` |

### B. Kompleksitas Proyek
| Syarat | Minimum | Rencana |
|--------|---------|---------|
| Aset objek berbeda | 5 | 11 |
| Jenis interaksi | 2 | 3 (mouse, keyboard, UI) |
| Animasi | 1 | 5 jenis (revolusi, rotasi, Bulan, asteroid, kamera) |
| Jenis pencahayaan | 2 | 2 (Point + Ambient) + kontrol intensitas |
| UI informatif | Ada | Info Card, status simulasi, FPS counter |
| Bantuan | Ada | Modal Bantuan (`?`/`H`) berisi kontrol, konsep, kredit & penggunaan AI |

## 4. Fitur Bonus
1. **Particle System** — Starfield (`THREE.Points`) dan Asteroid Belt (`THREE.Points`, rotasi perlahan).
2. **Shader Programming** — GLSL custom untuk Matahari (noise/pulse + Fresnel rim). Atmosfer Bumi *(opsional)*.

## 5. Kebutuhan Fungsional

### 5.1 Simulasi
- **F-01** Play/Pause (`Space`): waktu simulasi berhenti, kamera tetap bisa digerakkan.
- **F-02** Slider kecepatan `0×–5×` (default `1×`).
- **F-03** Slider skala planet `0.5×–1.5×` (default `1×`). Batas 1.5× dipilih agar tidak ada objek yang bertabrakan saat konjungsi (lihat DESIGN §3.3).
- **F-04** Toggle garis orbit (`O`), label nama (`L`), sabuk asteroid (`B`).
- **F-05** Slider intensitas cahaya Matahari dan cahaya ambient.
- **F-06** FPS counter kecil di pojok HUD.

### 5.2 Pemilihan & Kamera
- **F-07** Klik objek di canvas (raycast) atau tombol Quick Select atau tombol angka.
- **F-08** Camera follow: kamera ikut bergerak bersama objek terpilih, pengguna tetap bebas memutar dan zoom.
- **F-09** Info Card (kanan) muncul saat objek terpilih.
- **F-10** Reset Kamera (`R`) kembali ke overview; `Esc` membatalkan pilihan.

### 5.3 Peta Shortcut Final
| Tombol | Aksi | Tombol | Aksi |
|--------|------|--------|------|
| `Space` | Play/Pause | `R` | Reset kamera |
| `0` | Matahari | `O` | Toggle orbit |
| `1` | Merkurius | `L` | Toggle label |
| `2` | Venus | `B` | Toggle sabuk asteroid |
| `3` | Bumi | `H` / `?` | Buka/tutup Bantuan |
| `4` | Mars | `Esc` | Tutup modal / batal pilih |
| `5` | Jupiter | `6` | Saturnus |
| `7` | Bulan | `8` | Uranus |
| `9` | Neptunus | | |

### 5.4 Info Card (isi)
Nama, jenis objek, radius visual, jarak orbit (unit), periode orbit nyata (hari), axial tilt, 1–2 fakta singkat, serta nilai transformasi real-time (sudut orbit °, sudut rotasi °, skala aktif) diperbarui ±10 Hz. Untuk Matahari: tanpa orbit, tampilkan rotasi dan intensitas cahaya.

### 5.5 Modal Bantuan
Kontrol mouse, tabel shortcut, ringkasan konsep grafika yang dipakai, **catatan skala visual** (kecepatan orbit tidak proporsional dengan aslinya), kredit tekstur, dan pernyataan penggunaan AI.

## 6. Kebutuhan Non-Fungsional & Akademik
1. **Performa:** ≥ 55 FPS rata-rata di laptop standar (integrated GPU) pada Chrome/Edge/Firefox terbaru.
2. **Keterbacaan kode:** modular per tanggung jawab; setiap file ≤ ±250 baris; komentar pada bagian rumus transformasi dan shader.
3. **Lisensi aset:** hanya CC0/Public Domain atau prosedural; semua sumber dicantumkan di app dan laporan.
4. **Ketahanan:** aplikasi tetap berjalan bila tekstur gagal dimuat (fallback prosedural otomatis).
5. **Kesiapan presentasi:** semua konsep grafika dapat didemokan dari UI tanpa mengubah kode.

## 7. Acceptance Criteria (Terukur)
| ID | Kriteria | Cara Uji |
|----|----------|----------|
| AC-01 | Seluruh 11 objek tampil dan bergerak/berputar sesuai tabel data | Visual |
| AC-02 | Klik planet → kamera mulai berpindah < 100 ms dan Info Card muncul | Visual + stopwatch |
| AC-03 | Saat follow, planet tetap berada di tengah layar ±10% selama 30 detik pada kecepatan 1× | Visual |
| AC-04 | Pause menghentikan orbit & rotasi, tetapi `OrbitControls` tetap responsif | Manual |
| AC-05 | Skala 0.5×–1.5× tanpa objek saling tembus pada semua posisi orbit | Putar kecepatan 5× selama 2 menit, amati |
| AC-06 | Slider intensitas cahaya mengubah sisi siang/malam planet secara langsung | Visual |
| AC-07 | Semua shortcut di §5.3 berfungsi; tidak aktif saat fokus di input slider | Manual |
| AC-08 | Matikan jaringan/hapus folder `textures/` → app tetap tampil dengan tekstur prosedural | Manual |
| AC-09 | FPS ≥ 55 rata-rata pada laptop uji, dengan seluruh toggle aktif | FPS counter |
| AC-10 | Resize jendela & tab di-background 30 detik tidak merusak simulasi (tidak ada "lompatan") | Manual |
| AC-11 | Modal Bantuan memuat kredit tekstur dan pernyataan penggunaan AI | Manual |
| AC-12 | `npm run build` sukses dan hasil build berjalan di URL deploy | Manual |

## 8. Milestone (Asumsi 3 Minggu, Sesuaikan dengan Tenggat)
| Tahap | Waktu | Hasil | A1 | A2 | A3 |
|-------|-------|-------|----|----|----|
| M0 Setup | Hari 1–2 | Repo, Vite, versi dependensi dikunci, struktur folder kosong, deploy "hello cube" | ✔ | ✔ | ✔ |
| M1 Core | Mgg 1 | Scene, kamera, loop, lighting dasar | `createScene`, `createLights`, `main` | `planetsData` (data final) | `index.html`, `style.css` kerangka HUD |
| M2 Objek | Mgg 1–2 | Semua planet + Bulan + cincin + orbit bergerak | Shader Matahari | `createSolarSystem`, tekstur | Quick Select, Play/Pause |
| M3 Interaksi | Mgg 2 | Raycast, follow, shortcut, Info Card | Camera follow | `createParticles` | `raycaster`, `keyboard`, `uiController` |
| M4 Bonus & Polish | Mgg 3 | Partikel, shader final, label, FPS, Modal Bantuan | Optimasi | Atmosfer Bumi | Modal, kredit |
| M5 Final | Mgg 3 | Uji AC-01..12, README, video, slide | ✔ | ✔ | ✔ (video & slide) |

*Aturan kerja:* satu branch per anggota, merge ke `main` minimal tiap akhir tahap; `main` harus selalu bisa dijalankan.

## 9. Risiko & Mitigasi
| Risiko | Dampak | Mitigasi |
|--------|--------|----------|
| Tekstur gagal dimuat / lisensi tidak jelas | Tampilan polos | Fallback prosedural otomatis; hanya sumber CC0 |
| Performa turun di laptop lemah | Nilai UX turun | Titik (`Points`) bukan mesh; `setPixelRatio(min(dpr, 2))`; toggle bayangan default OFF |
| Konflik merge | Waktu hilang | Batas kepemilikan file per anggota (DESIGN §9) |
| Anggota tidak paham kode lain | Gagal tanya-jawab | Setiap anggota mempresentasikan 1 modul + simulasi tanya silang H-3 |
| Mepet tenggat | Fitur belum jadi | Prioritas: wajib → bonus → stretch; potong stretch dulu |
| Versi `three` berubah/API beda | Error build | `--save-exact`, kunci lockfile |

## 10. Definition of Done
- AC-01..AC-12 lulus (dicentang di `docs/TEST_CHECKLIST.md`).
- Kode di `main`, README berisi cara menjalankan, struktur proyek, kredit, dan pernyataan penggunaan AI.
- Deploy dapat dibuka publik; video demo ≤ 5 menit; slide 15 menit siap.
- Setiap anggota sanggup menjelaskan modulnya dan satu modul anggota lain.

## 11. Deliverables
| Luaran | Isi |
|--------|-----|
| GitHub Repository | Source, `README.md`, `docs/PRD.md`, `docs/DESIGN.md`, `docs/TEST_CHECKLIST.md` |
| Presentasi (15 menit) | Latar belakang, kebutuhan, desain, implementasi grafika, demo live, tanya-jawab |
| Video Demonstrasi | Kamera, klik planet, pencahayaan, skala, partikel/shader, bantuan |
| URL Deploy | GitHub Pages / Vercel |

## 12. Stretch Goals (Hanya Jika Semua DoD Terpenuhi)
Uranus & Neptunus, bayangan cincin Saturnus, grid/ruler jarak, mode "Skala Asli" sebagai perbandingan edukatif, dukungan sentuh.
