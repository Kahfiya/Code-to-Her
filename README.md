# Code-to-Her (Code Gift)

Kumpulan halaman web interaktif berbasis HTML5 Canvas tanpa dependency eksternal—berisi animasi 3D ASCII, surat terbakar, hingga lukisan pointillism yang bisa dipersonalisasi lewat URL untuk dikirim ke seseorang.

## Daftar Template

| Rute | Direktori | Deskripsi |
| --- | --- | --- |
| `/` atau `/home` | `home/` | Halaman utama untuk melihat pratinjau live, memilih tema warna, mengisi nama penerima, dan menyalin link. |
| `/bouquet` | `01-bouquet/` | **Lilac & Blue Dream Bouquet** — Buket bunga 3D ASCII dengan maskot kucing berkedip (`>w<` saat diklik) dan partikel hati. |
| `/garden` | `02-garden/` | **Midnight Starlight Garden** — Buket bunga 3D berputar dengan kunang-kunang malam dan teks puisi. |
| `/rose` | `04-rose/` | **Special Letter Rose** — Amplop surat bersegel lilin yang terbakar saat diklik lalu mekar menjadi mawar bercahaya. |
| `/teddy` | `05-teddy/` | **Starlit Pointillist Teddy** — Kotak kado pointillism di tepi danau malam yang terbuka saat diklik menjadi beruang memeluk hati. |

## Personalisasi via URL

Setiap template membaca query parameter langsung di browser:

- `to` (atau `name`): Nama penerima, maksimal 32 karakter. Contoh: `/bouquet?to=Peby`
- `color`: Tema warna bunga/aksen (`default`, `crimson`, `pink`, `lilac`, `blue`, `gold`, `sunset`). Contoh: `/rose?to=Peby&color=pink`
- `preview=1`: Membekukan animasi pada frame tertentu (dipakai oleh iframe kartu di `/home`).

## Menjalankan Secara Lokal

Proyek ini tidak memerlukan `npm install` maupun build step. Cukup jalankan server Node.js bawaan:

```bash
node server.js
```

Server berjalan di `http://localhost:8000` dengan routing clean URL yang meniru konfigurasi [vercel.json](vercel.json).

## Deploy

Konfigurasi rewrite URL sudah disiapkan di [vercel.json](vercel.json), sehingga seluruh folder bisa langsung dideploy sebagai static site di Vercel tanpa pengaturan tambahan.

## Struktur Proyek

```text
.
├── home/           # Galeri template & generator link personalisasi
├── 01-bouquet/     # Template buket 3D ASCII + maskot kucing
├── 02-garden/      # Template taman malam kunang-kunang
├── 04-rose/        # Template surat terbakar & mawar (adaptasi dari iremcnar/specialLetter)
├── 05-teddy/       # Template boneka beruang pointillism (terinspirasi dari Carcus0013)
├── server.js       # HTTP server lokal sederhana (Node.js)
├── vercel.json     # Clean URL & rewrite rules untuk Vercel
└── LICENSE         # Lisensi MIT
```

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT](LICENSE) — © 2026 Kahfiya Nur Gunami.
