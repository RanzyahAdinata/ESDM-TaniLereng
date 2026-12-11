# Checklist Kepatuhan Peraturan — MAGMA API Hackathon 2026

Dokumen ini menjadi panduan wajib selama pengembangan **TaniLereng** (Tim **Lihat Kebunku Telyu**) agar seluruh kode, arsitektur, dan dokumentasi 100% mematuhi **Peraturan dan Ketentuan** serta **Ketentuan Teknis dan Keamanan MAGMA API Hackathon 2026**.

## 1. Kredensial & Akses API MAGMA (Bagian 2 & 3)
- [x] `MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, dan `MAGMA_BEARER_TOKEN` hanya disimpan di environment variable server (`.env` / Vercel Env Vars), **TIDAK PERNAH** di kode sumber, Git history, atau client-side.
- [x] File `.env` diblokir oleh `.gitignore` dan `.env.example` disediakan.
- [x] Seluruh permintaan autentikasi dan request ke API MAGMA dilakukan dari **backend** (`backend/src/services/magmaService.js`).
- [x] Login dibatasi maksimal **1x per jam** per kredensial; bearer token disimpan & digunakan kembali.
- [x] Caching server-side wajib diterapkan (`backend/src/services/cacheService.js`); **dilarang polling < 3 detik**.

## 2. Keamanan Aplikasi (Bagian 7 — Bobot 7% dari 20% Fungsionalitas)
- [x] HTTPS otomatis aktif saat deploy ke Vercel.
- [x] Security headers via `helmet`, body size limit `1mb`, dan rate limiting via `express-rate-limit`.
- [ ] Validasi seluruh input pengguna menggunakan `zod` pada setiap endpoint baru.
- [ ] Jika ada fitur unggah berkas atau admin: wajib autentikasi + pembatasan tipe & ukuran berkas.
- [ ] Lampirkan hasil `npm audit` pada dokumentasi pengumpulan final.

## 3. Akurasi & Atribusi Informasi Kebencanaan (Bagian 8 — KRITIS)
- [x] Setiap tampilan informasi kebencanaan mencantumkan:
  1. Sumber: `"MAGMA Indonesia, PVMBG"`
  2. Waktu diterbitkan / terakhir diperbarui
  3. Disclaimer bahwa aplikasi **bukan merupakan kanal peringatan resmi PVMBG**
- [x] Data cache selalu disertai timestamp pembaruan dan tidak ditampilkan sebagai data terkini jika sudah kedaluwarsa.
- [ ] Status & tingkat aktivitas gunung api / bencana geologi **WAJIB** sama persis dengan data resmi MAGMA (dilarang mengubah, menafsirkan ulang, atau memprakirakan sebagai status resmi).
- [ ] Dilarang menggunakan logo PVMBG, Badan Geologi, atau Kementerian ESDM dengan cara yang memberi kesan layanan resmi.

## 4. Komponen Open Source & Asisten AI (Bagian 9 & 10)
- [x] Seluruh library, framework, database (PostgreSQL/Supabase), dan layanan peta (nantinya OpenStreetMap + Leaflet/MapLibre) wajib **open source** dengan lisensi jelas.
- [x] Seluruh komponen pihak ketiga & penggunaan asisten AI dicatat di `README.md`.
