# TaniLereng — MAGMA API Hackathon 2026

> **Tim:** Lihat Kebunku Telyu  
> **Tema:** Geological Disaster Resilience (Ketangguhan Masyarakat terhadap Bencana Geologi)  
> **Sumber Data Kebencanaan:** MAGMA Indonesia, PVMBG (`https://magma.esdm.go.id`)

> **Disclaimer:** Aplikasi ini **bukan** merupakan kanal peringatan resmi PVMBG. Seluruh status dan tingkat aktivitas kebencanaan resmi mengacu langsung pada data **MAGMA Indonesia, PVMBG**.

---

## Deskripsi Singkat

**TaniLereng** adalah aplikasi web responsif (desktop & mobile) yang dibangun untuk mendukung ketangguhan masyarakat kawasan lereng terhadap bencana geologi dengan memanfaatkan API resmi **MAGMA Indonesia (PVMBG)**.

---

## Arsitektur & Struktur Proyek

```text
ESDM-TaniLereng/
├── api/                     # Entrypoint Vercel Serverless Functions (/api/*)
├── backend/                 # Node.js + Express.js API Server (MAGMA proxy, cache, Supabase)
│   ├── src/
│   │   ├── config/          # Konfigurasi environment & Supabase client
│   │   ├── middleware/      # Rate limiter & error handler
│   │   ├── routes/          # Endpoint API aplikasi
│   │   └── services/        # MAGMA API server-side service & TTL cache
│   └── .env.example
├── frontend/                # React.js (Vite + Tailwind CSS) — responsif desktop & mobile
│   └── src/
│       ├── components/      # Navbar, AttributionFooter, dll.
│       ├── pages/           # Halaman aplikasi
│       └── services/        # Client API ke /api/* (tidak pernah memanggil MAGMA langsung)
├── docs/                    # Dokumentasi kepatuhan & teknis
├── .env.example             # Template variabel lingkungan
├── vercel.json              # Konfigurasi build & routing Vercel
└── package.json             # NPM Workspaces monorepo scripts
```

---

## Pemanfaatan API MAGMA & Keamanan

- Seluruh permintaan ke API MAGMA dilakukan eksklusif dari **sisi server (`backend`)**.
- Kredensial (`MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, `MAGMA_BEARER_TOKEN`) disimpan di environment variables dan tidak pernah masuk ke kode sumber, sisi klien, atau repositori Git.
- Autentikasi dibatasi maksimal **1 permintaan per jam** dengan mekanisme reuse bearer token.
- Menerapkan **server-side caching** dengan timestamp pembaruan serta rate limiting (tidak ada polling < 3 detik).

---

## Teknologi & Komponen Pihak Ketiga (Open Source)

| Komponen | Versi | Sumber | Lisensi |
| --- | --- | --- | --- |
| React | `^19.0.0` | https://react.dev | MIT |
| React Router | `^7.2.0` | https://reactrouter.com | MIT |
| Vite | `^6.2.0` | https://vite.dev | MIT |
| Tailwind CSS | `^4.0.9` | https://tailwindcss.com | MIT |
| Lucide React | `^0.475.0` | https://lucide.dev | ISC |
| Framer Motion | `^12.4.7` | https://motion.dev | MIT |
| Leaflet | `^1.9.4` | https://leafletjs.com | BSD-2-Clause |
| OpenStreetMap Tiles, Nominatim & Overpass | Peta, Geocoding & Lahan Pertanian | https://www.openstreetmap.org | ODbL / AGPLv3 |
| Open-Meteo Weather API | Data Curah Hujan | https://open-meteo.com | AGPLv3 / Data CC BY 4.0 |
| idb (IndexedDB) | `^8.0.2` | https://github.com/jakearchibald/idb | ISC |
| Express.js | `^4.21.2` | https://expressjs.com | MIT |
| Helmet | `^8.0.0` | https://helmetjs.github.io | MIT |
| CORS | `^2.8.5` | https://github.com/expressjs/cors | MIT |
| Express Rate Limit | `^7.5.0` | https://github.com/express-rate-limit/express-rate-limit | MIT |
| Zod | `^4.6.7` | https://zod.dev | MIT |
| Bcryptjs | `^3.0.2` | https://github.com/dcodeIO/bcrypt.js | MIT |
| JSON Web Token | `^9.0.2` | https://github.com/auth0/node-jsonwebtoken | MIT |
| Dotenv | `^16.4.7` | https://github.com/motdotla/dotenv | BSD-2-Clause |
| Supabase JS | `^2.49.1` | https://supabase.com | MIT (Backend: PostgreSQL / Apache-2.0) |
| Plus Jakarta Sans | Webfont | https://fonts.google.com/specimen/Plus+Jakarta+Sans | SIL OFL 1.1 |

---

## Petunjuk Instalasi & Menjalankan Secara Lokal

### Prasyarat
- Node.js `>= 20.0.0`
- npm `>= 10.0.0`

### Langkah Instalasi

1. Clone repositori:
   ```bash
   git clone https://github.com/RanzyahAdinata/ESDM-TaniLereng.git
   cd ESDM-TaniLereng
   ```
2. Install dependensi (monorepo workspaces):
   ```bash
   npm install
   ```
3. Salin template environment variable ke `backend/.env` dan isi kredensial Anda:
   ```bash
   cp backend/.env.example backend/.env
   ```
4. Jalankan mode pengembangan (Frontend + Backend bersamaan):
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3001/api/health`

5. Build untuk produksi:
   ```bash
   npm run build
   ```

6. Audit keamanan dependensi:
   ```bash
   npm run audit:deps
   ```

---

## Penggunaan Asisten Kecerdasan Artifisial (AI)

Sesuai Bagian 9 Ketentuan Teknis dan Keamanan MAGMA API Hackathon 2026:
- **Asisten AI:** Antigravity (Google DeepMind)
- **Kegunaan:** Membantu perancangan arsitektur proyek, penulisan boilerplate kode, implementasi praktik keamanan, dan penyusunan dokumentasi. Seluruh kode ditinjau dan dipertanggungjawabkan sepenuhnya oleh tim.
