# Test Checklist (AC-01 sampai AC-12)

Centang setiap item setelah diuji langsung pada build / dev server terbaru.

| ID | Kriteria | Status | Catatan Uji |
|----|----------|--------|-------------|
| AC-01 | Seluruh 13 objek (termasuk Uranus & Neptunus) tampil dan bergerak/berputar sesuai tabel data | [x] | Terverifikasi di browser |
| AC-02 | Klik planet -> kamera mulai berpindah < 100 ms dan Info Card muncul | [ ] | |
| AC-03 | Saat follow, planet tetap berada di tengah layar +-10% selama 30 detik pada kecepatan 1x | [ ] | |
| AC-04 | Pause menghentikan orbit & rotasi, tetapi `OrbitControls` tetap responsif | [ ] | |
| AC-05 | Skala 0.5x-1.5x tanpa objek saling tembus pada semua posisi orbit (uji 5x selama 2 menit) | [ ] | |
| AC-06 | Slider intensitas cahaya mengubah sisi siang/malam planet secara langsung | [ ] | |
| AC-07 | Semua shortcut di PRD §5.3 berfungsi; tidak aktif saat fokus di input slider | [ ] | |
| AC-08 | Matikan jaringan/hapus folder `public/textures/` -> app tetap tampil dengan tekstur prosedural | [ ] | |
| AC-09 | FPS >= 55 rata-rata pada laptop uji dengan seluruh toggle aktif | [ ] | |
| AC-10 | Resize jendela & tab di-background 30 detik tidak merusak simulasi (tidak ada lompatan) | [ ] | |
| AC-11 | Modal Bantuan memuat kredit tekstur dan pernyataan penggunaan AI | [ ] | |
| AC-12 | `npm run build` sukses dan hasil build berjalan di URL deploy | [ ] | |
