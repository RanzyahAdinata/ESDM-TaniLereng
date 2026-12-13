<p align="center">
  <img src="./frontend/public/assets/logo-tanilereng.png" alt="Logo TaniLereng" width="300" />
</p>

<h1 align="center">TaniLereng — Jujur di Data, Sigap di Lereng</h1>

<p align="center">
  <b>Aplikasi Web Kesiapsiagaan &amp; Pencatatan Kondisi Lahan Pertanian Lereng Berbasis MAGMA Indonesia (PVMBG)</b><br/>
  Karya Kompetisi <b>MAGMA API Hackathon 2026</b> — Pusat Vulkanologi dan Mitigasi Bencana Geologi (PVMBG), Badan Geologi, Kementerian ESDM<br/>
  Tema: <b>Geological Disaster Resilience</b> (Ketangguhan Masyarakat terhadap Bencana Geologi)
</p>

<p align="center">
  <a href="https://tanilereng.vercel.app"><img src="https://img.shields.io/badge/Live%20App-tanilereng.vercel.app-263024?style=for-the-badge&logo=vercel&logoColor=F3DF7C" alt="Live App" /></a>
  <a href="https://github.com/RanzyahAdinata/ESDM-TaniLereng"><img src="https://img.shields.io/badge/GitHub-ESDM--TaniLereng-4E6642?style=for-the-badge&logo=github" alt="Repository" /></a>
  <a href="#-instalasi--menjalankan-secara-lokal"><img src="https://img.shields.io/badge/Stack-React%2019%20%7C%20Express%20%7C%20Supabase-F3DF7C?style=for-the-badge&logoColor=1F261E" alt="Tech Stack" /></a>
  <a href="#-kepatuhan-keamanan--lisensi-terbuka"><img src="https://img.shields.io/badge/Data-MAGMA%20Indonesia%20PVMBG-166534?style=for-the-badge" alt="MAGMA PVMBG" /></a>
</p>

> **Disclaimer Wajib:** TaniLereng **bukan** kanal peringatan resmi PVMBG dan tidak menggantikan arahan instansi berwenang (PVMBG, Badan Geologi, maupun BPBD). Seluruh status zona kerentanan gerakan tanah dan laporan kejadian kebencanaan resmi bersumber langsung dari **MAGMA Indonesia, PVMBG** (`https://magma.esdm.go.id`). Catatan observasi dan pemeriksaan lapangan pengguna bersifat faktual belum terverifikasi.

---

## Ringkasan Eksekutif

Indonesia memiliki ratusan ribu hektare lahan pertanian hortikultura, sayur, kopi, teh, dan palawija yang berada di kawasan lereng vulkanik dan perbukitan aktif—seperti Dieng/Wonosobo, Lembang, Pangalengan, Garut, Batu, Berastagi, Agam, Kerinci, Gayo, Dempo, Kintamani, Sembalun, dan Malino. Petani lereng menghadapi dua tantangan nyata setiap musim hujan:

1. **Informasi geologis resmi belum terhubung ke petak lahan harian petani.** Data Zona Kerentanan Gerakan Tanah (ZKGT) dan laporan gerakan tanah PVMBG jarang dibaca per petak kebun secara rutin oleh petani atau koordinator kelompok tani.
2. **Pencatatan gejala awal di lapangan masih tersebar dan hilang saat sinyal lemah.** Gejala fisik seperti retakan tanah, sumbatan parit, rembesan air keruh, atau pohon miring sering tidak terdokumentasi rapi beserta foto dan koordinatnya untuk disampaikan ke penyuluh (PPL), aparat desa, atau BPBD.

**TaniLereng** hadir sebagai pendamping kerja lapangan *offline-first* (responsif desktop & mobile) yang menyatukan:
- **Data resmi MAGMA Indonesia (PVMBG)** secara utuh (4 tingkat zona kerentanan gerakan tanah, overlay peta WMS resmi, dan laporan kejadian gerakan tanah PVMBG 3 bulan terakhir per wilayah),
- **Data lingkungan aktual per koordinat blok** (kemiringan lereng & elevasi satelit Copernicus GLO-90 DEM, curah hujan 24 jam & prakiraan Open-Meteo, serta kelembapan tanah real-time 0–27 cm),
- **Alur kesiapsiagaan petani** (pemetaan poligon blok, pratinjau medan 3D satelit, cek rutin pekanan 5 poin, jurnal observasi foto + GPS, saran mitigasi BNPB kontekstual, dan ringkasan fakta siap kirim WhatsApp / cetak PDF A4).

---

## Tim Pengembang — Lihat Kebunku Telyu

| No. | Nama Lengkap | Peran |
| :---: | :--- | :--- |
| **1** | **Ranzyah Adinata Aldo Ala Alfreda** | Team Lead / Fullstack Engineer |
| **2** | **Anisah Pulungan** | Graphic Designer |
| **3** | **Kemal Farouq At-Tirmidzi** | UI/UX Designer |
| **4** | **Wafiq Aditiya Wiyono** | Product Analyst |

- **Institusi:** Telkom University
- **Aplikasi Produksi:** [https://tanilereng.vercel.app](https://tanilereng.vercel.app)
- **Repositori:** [https://github.com/RanzyahAdinata/ESDM-TaniLereng](https://github.com/RanzyahAdinata/ESDM-TaniLereng)

---

## Fitur Utama TaniLereng

### 1. Beranda Peta & Pemantauan Geologis Real-Time (`/beranda`)
- **Peta Interaktif OpenStreetMap + Overlay WMS Resmi PVMBG:** Menampilkan poligon seluruh blok lahan yang diwarnai sesuai 4 tingkat zona kerentanan resmi PVMBG (**Sangat Rendah**, **Rendah**, **Menengah**, **Tinggi**) dengan toggle layer resmi `pmbgi:zkgt_indonesia` dan `pmbgi:prakiraan_YYYY_M`.
- **Kartu Info Geologis & Faktor Geologis Lahan:** Menampilkan status zona PVMBG resmi verbatim, keterangan resmi PVMBG, serta 3 indikator aktual per koordinat blok: **Lereng** (sudut kemiringan `°` & elevasi `mdpl` dari Copernicus GLO-90 DEM), **Tanah** (profil tanah & kelembapan volumetrik aktual `%` kedalaman 0–27 cm dari Open-Meteo), dan **Potensi** (gabungan faktor lereng, kejenuhan tanah, PVMBG, dan temuan lapangan).
- **Laporan Gerakan Tanah PVMBG Wilayah Terkait:** Menampilkan laporan resmi gerakan tanah PVMBG dalam **3 bulan terakhir** yang disaring khusus untuk kabupaten/kota atau provinsi lahan aktif (diurutkan terbaru teratas, maksimal 2 di layar + modal *Lihat laporan lainnya* dan modal detail bacaan terstruktur).
- **Saran Mitigasi & Evakuasi Kontekstual (Kiat BNPB & PVMBG):** Menyesuaikan langkah kesiapsiagaan secara dinamis berdasarkan jenis tanaman/lahan, luas blok, zona PVMBG, curah hujan aktual, dan catatan temuan/foto yang dicatat pengguna, disertai tombol *Pelajari* untuk pembaruan real-time.
- **Cek Pekanan & Kontak Setempat:** Kalender mingguan otomatis (`Pekan 1–4`, reset otomatis tiap pergantian pekan/bulan) serta akses cepat kontak BPBD, PPL, dan Titik Kumpul.

### 2. Atur Lahan, Pemetaan Poligon & Pratinjau Medan 3D (`/peta`)
- **Pindah Wilayah Lahan Se-Indonesia:** Mendukung pencarian seluruh kecamatan/kabupaten di Indonesia via OpenStreetMap Nominatim + GPS perangkat, dilengkapi preset sentra pertanian lereng di Jawa, Sumatera (Berastagi, Agam, Kerinci, Gayo, Dempo), Bali (Kintamani), NTB (Sembalun), dan Sulawesi Selatan (Malino).
- **Deteksi Lahan Pertanian Aktual (OSM Overpass):** Memuat poligon lahan pertanian nyata di sekitar wilayah terpilih (hingga 25 blok aktual dengan penamaan alfabetis `Blok A–Z, AA–AZ, BA–BZ, ...`), serta penggantian blok atomik ke database saat pindah wilayah.
- **Gambar & Edit Poligon Interaktif:** Ketuk peta untuk menandai batas lahan, geser titik sudut bernomor secara langsung, klik 2× / klik kanan untuk menghapus titik, Undo/Reset, pencarian patokan (*Cari lokasi patokan...* mis. Gunung Merapi), drag-and-drop urutan kartu blok, dan tombol **Hapus Semua** dengan konfirmasi.
- **Pratinjau Medan 3D Satelit (MapLibre GL):** Klik titik blok di peta untuk membuka gelembung pratinjau 3D terrain satelit langsung di atas pin dengan mode sudut pandang **Datar** (elevasi rendah) & **Udara** (satelit atas), putar 360°, indikator kompas, dan tautan Google Street View.

### 3. Cek Lahan Rutin & Pemeriksaan Tambahan (`/cek-lahan`)
- **3 Mode Pemeriksaan:** *Cek Rutin* (5 poin pedoman PVMBG, Kementan, & BNPB), *Habis Hujan* (3 poin prioritas saat curah hujan ≥ 20 mm/24 jam), dan *Tanda Baru* (3 poin observasi cepat).
- **Kartu Poin 2 Pilihan yang Ramah Petani:** Setiap poin dilengkapi ikon visual dan dua tombol taktil jelas (**Tidak Ada Tanda** & **Ada Temuan**), progres animasi langsung, tombol cepat *Semua Tidak Ada Tanda*, serta aksi inline *Catat Temuan*.
- **Penguncian Submit Pekanan:** Setelah pemeriksaan disubmit (dengan dialog konfirmasi), pekan aktif ditandai centang (`✓`) dan terkunci hingga berganti pekan agar riwayat tetap jujur.

### 4. Jurnal Catatan Kondisi Lapangan (`/catatan`)
- **Form 4 Langkah Terpandu:** Unggah foto dari kamera/galeri (kompresi otomatis + penghapusan metadata EXIF demi privasi), pilih blok & tanggal, tag jenis temuan (*Retakan tanah*, *Sumbatan parit*, *Rembesan air*, *Pohon miring*, *Lainnya*), lebar retakan (`mm`), dan pengambilan koordinat GPS.
- **Filter Ringkas & Lightbox Foto:** Filter dropdown per blok dan per jenis temuan, pratinjau foto layar penuh (lightbox), ekspor cadangan JSON, serta penyimpanan **offline-first (IndexedDB)** yang otomatis tersinkron ke Supabase saat kembali daring.

### 5. Ringkasan Fakta, WhatsApp & Cetak PDF A4 (`/ringkasan`)
- **Ringkasan KPI & Tabel Fakta Per Blok:** Memilih cakupan seluruh kelompok tani atau satu blok tertentu dengan pembaruan curah hujan, elevasi `mdpl`, dan zona PVMBG otomatis per blok.
- **Bagikan & Cetak Instan:** Kirim teks ringkasan fakta langsung ke **WhatsApp**, **Salin Teks**, atau **Cetak / Simpan PDF A4** dengan tata letak dokumen khusus siap serah-terima ke penyuluh, desa, atau BPBD.

### 6. Buku Panduan Flipbook, Aksesibilitas & Panel Admin (`/admin`)
- **Buku Panduan Interaktif:** Animasi balik halaman 2 sisi bergaya buku digital yang otomatis tampil sekali saat pengguna baru mendaftar, lengkap dengan panduan visual 1–2–3.
- **Aksesibilitas Lapangan:** Mode perbesar teks **`A+`**, indikator status **Online/Offline**, pembaruan data otomatis saat login daring, dan pengaturan profil (edit nama, foto profil, ganti kata sandi).
- **Portal Admin Terpisah (`/admin`):** Halaman login dan dashboard CRUD khusus administrator untuk mengelola akun pengguna serta memantau seluruh catatan temuan lapangan lintas pengguna.

---

## Tampilan Antarmuka (Desktop & Mobile)

### Tampilan Desktop

| Landing Page (`Jujur di Data, Sigap di Lereng`) | Beranda — Peta, Info Geologis & Laporan PVMBG |
| :---: | :---: |
| <img src="./docs/screenshots/desktop-landing.png" alt="Landing Page Desktop TaniLereng" width="440" /> | <img src="./docs/screenshots/desktop-beranda.png" alt="Beranda Desktop TaniLereng" width="440" /> |

| Atur Lahan — Pemetaan Poligon & Cari Patokan | Ringkasan Fakta & Pratinjau Cetak PDF A4 |
| :---: | :---: |
| <img src="./docs/screenshots/desktop-atur-lahan.png" alt="Atur Lahan Desktop TaniLereng" width="440" /> | <img src="./docs/screenshots/desktop-ringkasan-pdf.png" alt="Ringkasan & PDF Desktop TaniLereng" width="440" /> |

### Tampilan Mobile (Responsif)

| Landing Page Mobile | Beranda & Info Geologis | Atur Lahan & Preview 3D | Ringkasan & Bagikan |
| :---: | :---: | :---: | :---: |
| <img src="./docs/screenshots/mobile-landing.jpg" alt="Landing Page Mobile TaniLereng" width="205" /> | <img src="./docs/screenshots/mobile-beranda.jpg" alt="Beranda Mobile TaniLereng" width="205" /> | <img src="./docs/screenshots/mobile-atur-lahan-3d.jpg" alt="Atur Lahan 3D Mobile TaniLereng" width="205" /> | <img src="./docs/screenshots/mobile-ringkasan.jpg" alt="Ringkasan Mobile TaniLereng" width="205" /> |

---

## Alur Penggunaan & Arsitektur Sistem

### Alur Pengguna Utama
1. **Masuk / Daftar (`/login`, `/register`)** → Pengguna baru memilih wilayah lereng dengan saran lokasi otomatis dan langsung disambut Buku Panduan interaktif.
2. **Pantau Wilayah (`/beranda`)** → Melihat peta blok lahan berwarna sesuai zona PVMBG, kemiringan DEM & kelembapan tanah aktual, laporan gerakan tanah PVMBG 3 bulan terakhir, dan saran mitigasi BNPB.
3. **Atur Batas Lahan (`/peta`)** → Pindah wilayah se-Indonesia, menandai/menggeser poligon batas blok, atau membuka pratinjau medan 3D satelit per titik blok.
4. **Cek Rutin & Catat Temuan (`/cek-lahan`, `/catatan`)** → Mengisi daftar periksa mingguan (tetap bisa offline) dan mendokumentasikan foto temuan lapangan beserta GPS.
5. **Bagikan Ringkasan Fakta (`/ringkasan`)** → Mengirim ringkasan fakta ke WhatsApp atau mencetak laporan PDF A4 ke penyuluh (PPL), aparat desa, atau BPBD setempat.

### Diagram Arsitektur & Alur Data

```mermaid
flowchart TD
    subgraph Client["Frontend Web App (React 19 + Vite 6 + Tailwind v4)"]
        User["Petani / Koordinator Lahan / Admin"]
        UI["Antarmuka Responsif (Desktop & Mobile) + Leaflet 2D + MapLibre 3D"]
        IDB[("IndexedDB Offline Cache (idb)")]
    end

    subgraph Backend["Backend Proxy & API Server (Node.js + Express / Vercel Serverless)"]
        AuthGW["Auth JWT + Bcrypt + Admin RBAC"]
        MagmaProxy["MAGMA Proxy + TTL Cache + Strict WMS Allowlist"]
        GeoProxy["Open-Meteo + Copernicus DEM + OSM Overpass Proxy"]
        WorkspaceAPI["Workspace Sync API (Atomic Block Replace, Checks, Notes)"]
    end

    subgraph External["Sumber Data Resmi & Terbuka"]
        MAGMA["MAGMA Indonesia API & WMS (PVMBG - ESDM)"]
        OpenMeteo["Open-Meteo Forecast & Copernicus GLO-90 DEM"]
        OSM["OpenStreetMap Tiles, Nominatim & Overpass"]
        Supabase[("Supabase PostgreSQL (users, farm_cards, farm_blocks, field_checks, field_notes)")]
    end

    User -->|Akses & Catat Offline/Online| UI
    UI <-->|Simpan Instan & Sinkronisasi| IDB
    UI -->|HTTPS /api/*| AuthGW
    UI -->|HTTPS /api/zona, /laporan, /wms| MagmaProxy
    UI -->|HTTPS /api/cuaca, /lokasi/*| GeoProxy
    UI -->|HTTPS /api/workspace/*| WorkspaceAPI

    MagmaProxy -->|Server-side Only + Token Reuse <=1x/jam| MAGMA
    GeoProxy --> OpenMeteo
    GeoProxy --> OSM
    AuthGW --> Supabase
    WorkspaceAPI --> Supabase
```

### Struktur Direktori Monorepo

```text
ESDM-TaniLereng/
├── api/                        # Entrypoint Vercel Serverless Function (/api/*)
├── backend/                    # Express.js API Server (MAGMA proxy, cache, auth, Supabase)
│   ├── src/
│   │   ├── config/             # Validasi env & koneksi Supabase
│   │   ├── middleware/         # Auth JWT, requireAdmin, rate limiter, error handler
│   │   ├── routes/             # auth.js, magma.js, workspace.js, admin.js
│   │   └── services/           # magmaService.js (token reuse & TTL cache), cacheService.js
│   └── .env.example
├── frontend/                   # React 19 + Vite 6 + Tailwind CSS v4
│   ├── public/assets/          # Logo, maskot Pak Tani, dan aset visual landing page
│   └── src/
│       ├── components/         # AppShell, SlopeMap, SlopeTerrain3D, MagmaStatusCards, GuideModal, ProfileModal
│       ├── context/            # AuthContext.jsx & WorkspaceContext.jsx (offline-first sync)
│       ├── data/               # regionPresets.js (preset lereng Jawa, Sumatera, Bali, NTB, Sulsel)
│       ├── pages/              # LandingPage, Login, Register, Beranda, Peta, CekLahan, Catatan, Ringkasan, Admin
│       ├── services/           # api.js & localStore.js (IndexedDB + kompresi foto tanpa EXIF)
│       └── utils/              # mitigationAdvisor.js & calendarUtils.js
├── docs/
│   ├── screenshots/            # Tangkapan layar Desktop & Mobile
│   └── *.md                    # Dokumentasi kepatuhan & arsitektur
├── supabase/                   # Skema SQL database PostgreSQL
├── vercel.json                 # Konfigurasi build & routing produksi Vercel
└── package.json                # NPM Workspaces scripts
```

---

## Akun Demo Pengujian (Untuk Dewan Juri)

Dewan juri dapat langsung mencoba seluruh fitur di **[https://tanilereng.vercel.app](https://tanilereng.vercel.app)** menggunakan akun demo berikut atau mendaftarkan akun baru di `/register`:

| Peran | Email | Password | Akses |
| :--- | :--- | :--- | :--- |
| **Pengguna (Petani / Koordinator)** | `demo@gmail.com` | `demo123456` | Beranda (`/beranda`), Atur Lahan (`/peta`), Cek Lahan (`/cek-lahan`), Catatan (`/catatan`), Ringkasan & PDF (`/ringkasan`) |
| **Administrator** | `admin@tanilereng.id` | `AdminTani2026!` | Portal Admin CRUD Pengguna & Catatan Temuan (`/admin`) |

---

## Instalasi & Menjalankan Secara Lokal

### Prasyarat
- **Node.js** `>= 20.0.0`
- **npm** `>= 10.0.0`

### Langkah-Langkah
1. **Clone repositori:**
   ```bash
   git clone https://github.com/RanzyahAdinata/ESDM-TaniLereng.git
   cd ESDM-TaniLereng
   ```
2. **Install seluruh dependensi monorepo:**
   ```bash
   npm install
   ```
3. **Konfigurasi variabel lingkungan backend:**
   ```bash
   cp backend/.env.example backend/.env
   ```
   Isi kredensial pada `backend/.env` (`MAGMA_EMAIL`/`MAGMA_PASSWORD` atau token MAGMA, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`). Jangan pernah menyimpan file `.env` ke Git.
4. **Siapkan skema database Supabase:**
   Jalankan skrip SQL di folder `supabase/` melalui **SQL Editor** pada dashboard Supabase Anda.
5. **Jalankan mode pengembangan (Frontend + Backend bersamaan):**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3001/api/health`
6. **Build produksi & audit dependensi:**
   ```bash
   npm run build
   npm run audit:deps
   ```

---

## Kepatuhan, Keamanan & Lisensi Terbuka

### Kepatuhan Teknis MAGMA API Hackathon 2026
- **Server-Side Proxy Eksklusif:** Seluruh panggilan ke MAGMA API dan WMS (`pmbgi:zkgt_indonesia`, `pmbgi:prakiraan_*`) berjalan eksklusif melalui backend dengan validasi bounding box Indonesia, strict WMS allowlist (anti-SSRF), Helmet, CORS, dan rate limiting.
- **Keamanan Kredensial:** Tidak ada API key, password MAGMA, JWT secret, maupun service-role key yang dikirim ke sisi klien atau tercatat dalam repositori Git.
- **Efisiensi Permintaan & Caching:** Token autentikasi MAGMA digunakan ulang (≤ 1 permintaan autentikasi per jam), dengan TTL cache server-side untuk zona (7 hari), laporan (1 jam), detail laporan (24 jam), cuaca/DEM (30 menit), serta tanpa polling otomatis di bawah 3 detik.
- **Integritas Data Resmi & Atribusi:** Status kerentanan PVMBG dan naskah laporan resmi ditampilkan utuh tanpa mengubah makna, dilengkapi atribusi **MAGMA Indonesia, PVMBG** dan disclaimer **Bukan kanal peringatan resmi PVMBG** di setiap halaman dan hasil cetak PDF.

### Pustaka & Sumber Data Pihak Ketiga (100% Open Source / Publik)

| Komponen / Sumber Data | Fungsi | Sumber | Lisensi |
| :--- | :--- | :--- | :--- |
| **MAGMA Indonesia API & WMS (PVMBG)** | Data resmi ZKGT & laporan gerakan tanah | https://magma.esdm.go.id | Data Publik Resmi PVMBG (Kementerian ESDM) |
| **React 19 & React Router 7** | Framework UI & SPA routing | https://react.dev | MIT |
| **Vite 6 & Tailwind CSS v4** | Build tool & utility-first styling | https://vite.dev | MIT |
| **Framer Motion 12** | Animasi transisi, drag-and-drop & flipbook | https://motion.dev | MIT |
| **Lucide React** | Ikonografi antarmuka | https://lucide.dev | ISC |
| **Leaflet 1.9** | Peta 2D interaktif & gambar poligon | https://leafletjs.com | BSD-2-Clause |
| **MapLibre GL JS 5** | Visualisasi medan 3D satelit (POV Datar/Udara) | https://maplibre.org | BSD-3-Clause |
| **OpenStreetMap, Nominatim & Overpass** | Peta dasar, geocoding & lahan tani aktual | https://www.openstreetmap.org | ODbL / AGPLv3 |
| **Open-Meteo & Copernicus GLO-90 DEM** | Curah hujan, kelembapan tanah & elevasi DEM | https://open-meteo.com | AGPLv3 / CC BY 4.0 |
| **idb (IndexedDB)** | Penyimpanan lokal *offline-first* | https://github.com/jakearchibald/idb | ISC |
| **Express.js, Helmet, CORS, Zod, Bcryptjs, JWT** | REST API, validasi, & keamanan backend | https://expressjs.com | MIT / BSD-2-Clause |
| **Supabase JS & PostgreSQL** | Database cloud & sinkronisasi workspace | https://supabase.com | MIT / PostgreSQL License |
| **Plus Jakarta Sans** | Tipografi utama antarmuka | Google Fonts | SIL OFL 1.1 |

---

## Transparansi Penggunaan AI (Bagian 9 Ketentuan Hackathon)

Sesuai **Bagian 9 Ketentuan Teknis dan Keamanan MAGMA API Hackathon 2026**:
- **Alat yang Digunakan:** Asisten pemrograman berbasis AI (**Google Antigravity**) digunakan untuk membantu penyusunan boilerplate komponen UI, refactoring kode, pengujian build, dan penyusunan dokumentasi teknis.
- **Kontrol & Verifikasi Tim:** Seluruh keputusan arsitektur, kurasi domain pertanian lereng, keamanan proxy MAGMA, validasi data aktual, pengujian fungsional desktop & mobile, serta kepatuhan penuh terhadap pedoman PVMBG berada sepenuhnya di bawah tanggung jawab **Tim Lihat Kebunku Telyu**.

---

<p align="center">
  Dibuat oleh <b>Tim Lihat Kebunku Telyu — Telkom University</b> untuk <b>MAGMA API Hackathon 2026</b><br/>
  <i>Jujur di Data, Sigap di Lereng.</i>
</p>
