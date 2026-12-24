# TitikAir

**Peta laporan warga tentang kekurangan air bersih di Indonesia.**
Warga menandai lokasi dan menceritakan kondisi air; admin memverifikasi dengan kerangka penilaian terbuka; publik melihat sebaran dan prioritasnya di peta.

> Prototipe hackathon. **Seluruh 32 lokasi dan 6 inisiatif di dalam aplikasi adalah data simulasi**, bukan data krisis nyata, dan ditandai "Data simulasi" di setiap tampilan.

Situs: <https://titikair.netlify.app>

![Beranda TitikAir](docs/screenshots/home-hero.jpg)

---

## Daftar isi

1. [Masalah](#masalah)
2. [Solusi](#solusi)
3. [Fitur utama](#fitur-utama)
4. [Tangkapan layar](#tangkapan-layar)
5. [Teknologi](#teknologi)
6. [Arsitektur](#arsitektur)
7. [Menjalankan secara lokal](#menjalankan-secara-lokal)
8. [Variabel lingkungan](#variabel-lingkungan)
9. [Basis data](#basis-data)
10. [Deploy](#deploy)
11. [Pengujian dan pemeriksaan](#pengujian-dan-pemeriksaan)
12. [Keamanan](#keamanan)
13. [Sumber data](#sumber-data)
14. [Peta jalan](#peta-jalan)
15. [Keterbatasan](#keterbatasan)

---

## Masalah

Statistik nasional menunjukkan akses air minum "layak" hampir universal, tetapi angka rata-rata menyembunyikan dua celah:

| Fakta | Sumber |
|---|---|
| 92,64% rumah tangga punya akses air minum layak pada 2024, tetapi Papua Pegunungan hanya 30,64% (Jakarta 99,96%). | BPS, Persentase rumah tangga dengan akses sumber air minum layak menurut provinsi, 2024 |
| Hanya 11,9% rumah tangga punya akses air minum **aman** (15% perkotaan, 8% perdesaan); 7 dari 10 rumah tangga mengonsumsi air yang terkontaminasi *E. coli*. | Kemenkes, Studi Kualitas Air Minum Rumah Tangga (SKAM-RT) 2020 |
| Di rumah tangga tanpa air di lokasi, perempuan dan anak perempuan menjadi pengambil air utama di 7 dari 10 rumah tangga. | WHO/UNICEF JMP, *Progress on household drinking water, sanitation and hygiene 2000–2022: special focus on gender* (2023) |

Statistik resmi bersifat agregat (provinsi/kabupaten, tahunan). Yang sering hilang adalah **di dusun mana, sejak kapan, dan seberapa parah**, informasi yang dimiliki warga tetapi tidak punya saluran yang terstruktur dan dapat diverifikasi.

## Solusi

TitikAir mengubah cerita warga menjadi titik data yang dapat diverifikasi dan diprioritaskan:

1. **Lapor**: warga menandai titik di peta, menjawab lima pertanyaan kondisi air dalam bahasa sehari-hari, dan bercerita. Tanpa akun, sekitar 3 menit.
2. **Verifikasi**: laporan masuk berstatus *Menunggu*, tidak pernah terverifikasi otomatis. Admin meninjau dan menetapkan tingkat keparahan dengan kerangka penilaian 6 parameter.
3. **Prioritaskan dan pantau**: peta, statistik, dan indeks prioritas dihitung dari satu sumber data; pelapor melacak status dengan nomor laporan sampai bantuan selesai.

## Fitur utama

- **Pelaporan warga 3 langkah** dengan validasi, peringatan bila titik berada di laut, pengisian provinsi otomatis dari batas wilayah, unggah foto (dikompres di browser), dan halaman konfirmasi berisi nomor laporan.
- **Peta krisis interaktif**: penanda menurut tingkat keparahan atau status, pengelompokan (klaster), batas 34 provinsi, mode kepadatan laporan per provinsi, filter kawasan/provinsi/kabupaten/status/tingkat/sumber/kualitas/jarak/penyebab, pencarian dengan saran, skala dan koordinat kursor.
- **Detail laporan**: arti status dan langkah berikutnya, cerita warga, riwayat status bertanggal, rincian penilaian, rekomendasi, kartu cerita yang bisa diunduh.
- **Laporan diteruskan ke email tim** lewat Netlify Forms (beserta foto dan tautan Google Maps); halaman konfirmasi menampilkan apakah salinan terkirim, dengan tombol kirim ulang.
- **Pelacakan laporan** dengan nomor `TA-xxx`; daftar laporan yang dikirim dari perangkat yang sama.
- **Dasbor admin**: antrean verifikasi, tinjau/verifikasi/tolak dengan alasan, kelola lokasi dan inisiatif, atur ulang data demo.
- **Statistik**: linimasa laporan, peta dampak, sebaran tingkat, peringkat provinsi, penyebab, status, tren bulanan; setiap grafik punya tampilan tabel.
- **Aksesibilitas**: kontras teks ≥ 4,5:1, navigasi papan ketik, penanda dibedakan bentuk dan warna, menghormati *reduced motion*.

## Tangkapan layar

| Peta krisis (status + kepadatan per provinsi) | Detail laporan |
|---|---|
| ![Peta](docs/screenshots/map-density.jpg) | ![Detail](docs/screenshots/map-detail.jpg) |
| **Formulir laporan, langkah 2** | **Konfirmasi setelah kirim** |
| ![Lapor](docs/screenshots/report-2.jpg) | ![Konfirmasi](docs/screenshots/report-success.jpg) |
| **Dasbor admin** | **Statistik** |
| ![Admin](docs/screenshots/admin.jpg) | ![Statistik](docs/screenshots/stats.jpg) |

Tampilan ponsel: [beranda](docs/screenshots/m-home.jpg), [peta](docs/screenshots/m-map.jpg), [lapor](docs/screenshots/m-report.jpg).

## Teknologi

| Lapisan | Teknologi |
|---|---|
| Antarmuka | React 18, Vite 6, React Router 7 (HashRouter), Tailwind CSS 3 |
| Peta | Leaflet 1.9 + react-leaflet 4, ubin Esri (Light Gray, Topo, Imagery), batas provinsi GeoJSON |
| Grafik | Recharts 2 |
| Data | `localStorage` browser di atas data awal JSON (lihat [Basis data](#basis-data)) |
| Huruf | Newsreader + DM Sans (dibundel lewat @fontsource, tanpa CDN) |
| Kualitas | ESLint 9, uji alur end-to-end dengan Playwright (93 pemeriksaan) |
| Hosting | Netlify (situs statis) |

Tidak ada server aplikasi atau basis data terkelola pada versi ini; semuanya berjalan di browser.

## Arsitektur

```mermaid
flowchart LR
  subgraph Browser["Browser pengguna"]
    UI["Halaman React<br/>Beranda, Peta, Lapor, Lacak,<br/>Statistik, Admin"]
    CTX["DataContext<br/>(state + aksi)"]
    SEL["selectors.js<br/>semua angka dihitung di sini"]
    ASM["assessment.js<br/>kerangka penilaian 6 parameter"]
    REPO["repository.js<br/>lapisan penyimpanan"]
    LS[("localStorage<br/>titikair:data:v1")]
    SEED[["Data awal JSON<br/>32 lokasi, 6 inisiatif (simulasi)"]]
    UI --> CTX --> REPO --> LS
    SEED --> REPO
    UI --> SEL
    CTX --> ASM
  end
  subgraph Static["Netlify (berkas statis)"]
    APP["index.html + aset JS/CSS"]
    GEO["geo/provinsi.json<br/>batas 34 provinsi"]
  end
  ESRI["Esri tile services<br/>peta dasar + label"]
  FORMS["Netlify Forms<br/>form 'laporan'"]
  MAIL["Email tim TitikAir"]
  UI -- "laporan baru (multipart)" --> FORMS -- "notifikasi" --> MAIL
  APP --> UI
  GEO --> UI
  ESRI --> UI
  REPO -. "tahap berikutnya" .-> SB[("Supabase<br/>Postgres + Auth + Storage")]
```

Prinsip desain:

- **Satu sumber angka.** Beranda, peta, statistik, dan admin memakai fungsi yang sama di `src/lib/selectors.js`, sehingga angka tidak pernah berbeda antarhalaman.
- **Penyimpanan dapat diganti.** Semua baca/tulis melewati `src/store/repository.js` (`load`, `save`, `reset`). Mengganti ke Supabase tidak mengubah komponen UI.
- **Status sebagai alur tetap**: `pending → under_review → verified → assistance_planning → completed`, atau `rejected` dengan alasan. Setiap perubahan dicatat di `history`.

```
src/
  components/   ui/, map/, charts/, shared/, layout/, geo/, motion/, story/
  pages/        halaman publik + admin/
  lib/          assessment, selectors, constants, geo, markerShapes, format, ...
  store/        DataContext, repository
  data/         locations.json, initiatives.json, articles.js, indonesiaGeo.js
  config/       media.js (foto dan kredit)
public/geo/     provinsi.json (batas provinsi yang disederhanakan)
scripts/        pembangkit data simulasi, garis pantai, pemeriksa data dan geometri
tests/          e2e.mjs (Playwright)
```

## Menjalankan secara lokal

Prasyarat: Node.js 20 atau lebih baru.

```bash
git clone <url-repositori-ini> titikair
cd titikair
npm ci
npm run dev          # http://localhost:5173
```

Build produksi:

```bash
npm run build        # hasil di dist/
npm run preview      # http://localhost:4173
```

Admin: buka `/#/admin`, kata sandi demo `titikair-demo` (lihat [Keamanan](#keamanan)).
Tombol **Atur ulang data demo** di admin mengembalikan data simulasi awal, berguna sebelum presentasi.

## Variabel lingkungan

Versi ini **tidak membutuhkan variabel lingkungan**. `.env.example` mendokumentasikan variabel yang disiapkan untuk integrasi Supabase berikutnya; kode belum membacanya.

## Basis data

Belum ada basis data server. Data disimpan per browser di `localStorage` (kunci `titikair:data:v1`), diinisialisasi dari `src/data/locations.json` dan `src/data/initiatives.json`.

Konsekuensinya: laporan yang dikirim di satu perangkat tidak terlihat di perangkat lain. Rencana migrasi ke Supabase:

1. Tabel `locations` dan `initiatives` mengikuti bentuk objek JSON yang ada; `history` sebagai tabel terpisah.
2. Buat `supabaseRepository` dengan fungsi `load`, `save`, `reset` dan ganti ekspor `repository`.
3. Ganti autentikasi demo dengan Supabase Auth + Row Level Security: publik hanya boleh `insert` laporan berstatus `pending` dan membaca kolom publik; kontak pelapor hanya untuk peran admin.
4. Foto ke Supabase Storage, bukan data URL.

## Deploy

Situs saat ini di-hosting di Netlify sebagai berkas statis.

**Opsi A: hubungkan repositori (disarankan).** Netlify → *Add new site* → *Import from Git* → pilih repositori ini. `netlify.toml` sudah mengatur `npm ci && npm run build` dan folder `dist`.

**Opsi B: unggah manual.**

```bash
npm run build
npx netlify-cli deploy --prod --dir dist --site <nama-situs>
```

`public/_headers` menambahkan header keamanan dasar pada kedua opsi.

### Meneruskan laporan ke email

Setiap laporan baru dikirim ke form Netlify bernama `laporan` (dideklarasikan statis di `index.html`, dikirim oleh `src/lib/notify.js`). Alamat email **tidak** ada di kode; diatur di dasbor Netlify:

1. Netlify → situs → **Forms** → *Enable form detection* (sekali saja), lalu deploy ulang.
2. **Site configuration → Notifications → Emails and webhooks → Form submission notifications → Add notification → Email notification**.
3. Isi alamat email tim, pilih form `laporan`, simpan.

Paket gratis Netlify menerima 100 kiriman form per bulan. Di luar Netlify (mis. `npm run dev`), kiriman gagal dan aplikasi menampilkan "belum terkirim"; laporan tetap tersimpan lokal.

## Pengujian dan pemeriksaan

```bash
npm run lint         # ESLint, harus bersih
npm run check:data   # konsistensi data simulasi: tingkat vs penilaian, urutan riwayat, tanggal, relasi inisiatif
npm run check:security  # sanitasi localStorage, URL foto, dan escaping HTML
npm run build && npm run preview
npm run test:e2e     # di terminal lain; butuh: npx playwright install chromium

# Menguji situs live (jaringan luar tidak diblokir, uji khusus offline dilewati)
BASE_URL=https://titikair.netlify.app ALLOW_NETWORK=1 npm run test:e2e
```

`tests/e2e.mjs` menelusuri 93 pemeriksaan: intro, beranda, peta (filter, kawasan, batas provinsi, pencarian, simbologi, keadaan kosong), laporan sampai `TA-033`, pelacakan, verifikasi admin yang mengubah penanda, konsistensi angka antarhalaman, rute, dan tampilan ponsel. Jaringan luar diblokir selama uji untuk memastikan aplikasi tetap berfungsi tanpa ubin peta dan foto.

## Keamanan

- Tidak ada kunci API, token, atau kredensial di repositori. Ubin Esri dan foto Unsplash dipakai tanpa kunci.
- **Login admin adalah demo**: kata sandi `titikair-demo` sengaja ditampilkan di layar masuk dan berada di kode klien. Login ini hanya membuka tampilan admin atas data di browser pengunjung sendiri; tidak ada data server yang dilindungi olehnya. Jangan dipakai untuk data nyata sebelum migrasi ke Supabase Auth. Sesi demo kedaluwarsa setelah 8 jam, dan lima kata sandi salah mengunci formulir selama 60 detik.
- Data di `localStorage` disanitasi saat dimuat dan disimpan: kolom dibatasi panjangnya, koordinat dicek, dan foto hanya diterima sebagai data URL gambar raster (JPEG/PNG/WebP/GIF). URL `javascript:` atau `data:text/html` tidak dirender.
- Unggahan foto menolak SVG dan memeriksa magic bytes sebelum dikompres di kanvas.
- Kontak pelapor tidak ditampilkan di peta publik.
- `npm audit`: 0 kerentanan (React Router diperbarui ke 7.18 untuk menutup advisori open redirect dan ReDoS).
- Header keamanan lewat `public/_headers`, `netlify.toml`, dan server `vite preview`: CSP, HSTS (Netlify), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, dan `Cross-Origin-Opener-Policy`.

## Sumber data

| Data | Sumber dan lisensi |
|---|---|
| Lokasi, inisiatif | Simulasi, dibangkitkan `scripts/generate-seed.mjs`; semua titik dicek berada di dalam provinsinya |
| Batas provinsi | geoBoundaries gbOpen IDN ADM1 (OpenStreetMap, ODbL 1.0), tahun batas 2017, disederhanakan ~450 m. Belum mencakup pemekaran Papua 2022 |
| Garis pantai beranda | Natural Earth 1:50m (domain publik) |
| Peta dasar | © Esri, kontributor OpenStreetMap |
| Foto | Foto hero: dokumentasi tim. Foto lain: Unsplash (lihat halaman Tentang → Kredit foto) |
| Statistik di README dan presentasi | BPS 2024; Kemenkes SKAM-RT 2020; WHO/UNICEF JMP 2023 |

## Peta jalan

| Tahap | Rencana |
|---|---|
| 1. Data bersama | Supabase (Postgres, Auth, Storage), RLS, laporan lintas perangkat |
| 2. Jangkauan | PWA luring dengan antrean kirim, pelaporan lewat WhatsApp/SMS untuk wilayah tanpa data seluler stabil |
| 3. Verifikasi lapangan | Peran verifikator desa/puskesmas, lampiran hasil uji kualitas air |
| 4. Integrasi | Ekspor data terbuka (CSV/GeoJSON), lapisan referensi BPS per kabupaten, batas provinsi pascapemekaran Papua 2022 |
| 5. Uji pengguna | Uji coba dengan komunitas dan mitra di 1–2 kabupaten sebelum klaim dampak apa pun |

## Keterbatasan

- Data tersimpan di `localStorage`; tidak ada sinkronisasi antarperangkat. Salinan tiap laporan baru dikirim ke email tim lewat Netlify Forms, tetapi perubahan status oleh admin tidak kembali ke pelapor.
- Autentikasi admin adalah demo.
- Unggah video belum didukung (butuh penyimpanan server).
- Peta dasar dan foto Unsplash membutuhkan internet; tanpa internet, penanda, filter, dan detail tetap berfungsi.
- Kerangka penilaian adalah kerangka proyek, bukan standar resmi.
- Belum ada survei atau uji pengguna; aplikasi belum dipakai oleh komunitas nyata.

## Lisensi

Belum ditentukan oleh tim. Sampai ada berkas `LICENSE`, hak cipta kode tetap pada tim TitikAir. Data pihak ketiga mengikuti lisensinya masing-masing (lihat [Sumber data](#sumber-data)).
