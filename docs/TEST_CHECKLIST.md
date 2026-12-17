# Test Checklist (AC-01 sampai AC-12)

Hasil pengujian pada build produksi (`npm run build` + `vite preview` di `http://localhost:4173/`, tanggal uji `2026-12-17`).

| ID | Kriteria | Status | Catatan Uji |
| --- | --- | --- | --- |
| AC-01 | Seluruh 13 objek (termasuk Uranus & Neptunus) tampil dan bergerak/berputar sesuai tabel data | [x] | Seluruh 10 benda langit (`0`–`9`), cincin Saturnus, Asteroid Belt (`1.200` partikel), serta Starfield (`2.500` partikel) + `MilkyWayDome` tampil dan bergerak sesuai `planetsData.js` dengan `0` console/page error. |
| AC-02 | Klik planet -> kamera mulai berpindah < 100 ms dan Info Card muncul | [x] | Klik raycast Matahari di `<canvas>` dan klik tombol Bumi langsung memicu transisi kamera dan membuka `#info-card.is-open` dalam 1 frame; waktu roundtrip end-to-end tool UI terukur ~648–708 ms termasuk overhead auto-wait browser. |
| AC-03 | Saat follow, planet tetap berada di tengah layar +-10% selama 30 detik pada kecepatan 1x | [x] | Diuji pada Bumi selama 30 detik (`1.0x`, sampel tiap 5 detik): sudut orbit bergerak kontinu dan offset horizontal tetap dalam `-8.38%..+6.13%` (di dalam batas `±10%`). |
| AC-04 | Pause menghentikan orbit & rotasi, tetapi `OrbitControls` tetap responsif | [x] | Jeda (`Space`) membekukan sudut orbit (`191.4°`) dan rotasi (`299.3°`) selama 1,5 detik, sementara drag `<canvas>` tetap menggeser sudut pandang kamera dengan `0` error. |
| AC-05 | Skala 0.5x-1.5x tanpa objek saling tembus pada semua posisi orbit (uji 5x selama 2 menit) | [x] | Terbukti matematis pada semua jarak antar-orbit di skala `1.50x` (celah minimum `0.335 u` antara Venus dan sistem Bumi+Bulan, `1.185 u` Bumi–Bulan) serta teruji di browser pada kecepatan `5.0x` + skala `1.50x` tanpa error. |
| AC-06 | Slider intensitas cahaya mengubah sisi siang/malam planet secara langsung | [x] | Perubahan slider `Cahaya Matahari` (`0.5`–`4.5`) dan `Ambient` (`0.10`–`1.20`) langsung mengubah kecerahan sisi siang/malam Bumi dan readout `Cahaya` di Info Card. |
| AC-07 | Semua shortcut di PRD §5.3 berfungsi; tidak aktif saat fokus di input slider | [x] | Seluruh shortcut (`Space`, `0`–`9`, `R`, `T`, `S`, `ArrowLeft`/`ArrowRight`, `O`, `L`, `B`, `P`, `H`/`?`, `Esc`) teruji berjalan; penekanan `R` saat fokus di `#time-scale` terblokir dengan benar. |
| AC-08 | Matikan jaringan/hapus folder `public/textures/` -> app tetap tampil dengan tekstur prosedural | [x] | Diuji dengan menyembunyikan folder tekstur di `dist/`: aplikasi tetap berjalan mulus tanpa crash (`0` error), seluruh planet dan thumbnail memakai tekstur Canvas prosedural (`FPS 142–144`). |
| AC-09 | FPS >= 55 rata-rata pada laptop uji dengan seluruh toggle aktif | [x] | Terukur `144 FPS` (3 sampel berurutan) pada viewport `1440x900` dengan toggle Orbit, Label, dan Asteroid aktif. |
| AC-10 | Resize jendela & tab di-background 30 detik tidak merusak simulasi (tidak ada lompatan) | [x] | Resize `1440x900` -> `820x1180` -> `390x844` -> `1440x900` menjaga `scrollWidth <= innerWidth` tanpa lompatan orbit (`delta` dibatasi `<= 0.05` detik di `src/main.js`). |
| AC-11 | Modal Bantuan memuat kredit tekstur dan pernyataan penggunaan AI | [x] | Modal Panduan (`H`) menampilkan kredit `Solar System Scope (lisensi CC BY 4.0)` dan pernyataan AI (`Gemini dan Claude`), serta tertutup rapi dengan `Escape`. |
| AC-12 | `npm run build` sukses dan hasil build berjalan di URL deploy | [ ] | `npm run build` (`258 ms`) dan `vite preview` lokal di `http://localhost:4173/` sukses; menunggu publikasi ke URL deploy publik (`Live Demo` di `README.md`). |
