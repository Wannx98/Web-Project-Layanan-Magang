# SIMAGANG — Sistem Informasi Layanan Magang

<p align="center">
  <strong>Platform pengelolaan layanan magang dan MBKM berbasis web</strong><br />
  UIN Syarif Hidayatullah Jakarta
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Laravel-12.x-FF2D20?logo=laravel&logoColor=white" alt="Laravel 12" />
  <img src="https://img.shields.io/badge/PHP-8.2%2B-777BB4?logo=php&logoColor=white" alt="PHP 8.2+" />
  <img src="https://img.shields.io/badge/Next.js-16.x-000000?logo=next.js&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/License-MIT-green.svg" alt="MIT License" />
</p>

---

## Tentang SIMAGANG

**SIMAGANG** (Sistem Informasi Layanan Magang) adalah aplikasi berbasis web untuk membantu proses pengelolaan kegiatan magang mahasiswa. Sistem ini menghubungkan mahasiswa, dosen pembimbing, administrator, dan instansi mitra dalam satu alur layanan.

SIMAGANG dirancang untuk mendukung pengelolaan pengajuan magang, pemeriksaan dokumen, proses screening, pemantauan status pengajuan, serta rekomendasi program magang berbantuan AI.

## Fitur Utama

### 🎓 Mahasiswa
- Registrasi dan autentikasi akun mahasiswa.
- Melihat daftar program magang yang tersedia.
- Mengajukan magang melalui jalur reguler.
- Mengajukan magang mandiri dengan mengisi informasi instansi dan posisi.
- Mengunggah dokumen persyaratan pengajuan.
- Memantau status dan riwayat proses pengajuan.
- Mengirim ulang dokumen atau pengajuan yang memerlukan perbaikan.
- Mendapatkan rekomendasi program magang berbantuan AI berdasarkan data mata kuliah dan CPMK.

### 👨‍🏫 Dosen
- Melihat pengajuan magang mahasiswa bimbingan.
- Melakukan screening pengajuan magang reguler.
- Melakukan screening pengajuan magang mandiri melalui alur terpisah.
- Melihat informasi mahasiswa dan dokumen pengajuan.
- Mengelola data mata kuliah dan CPMK sesuai hak akses.

### 🛠️ Administrator
- Mengelola dan meninjau pengajuan magang.
- Memeriksa dokumen serta memberikan keputusan administrasi.
- Meninjau pengajuan magang reguler dan mandiri.
- Mengelola program magang dan informasi persyaratannya.
- Mengelola proses verifikasi data CPMK.

### 🏢 Instansi Mitra
- Registrasi akun instansi.
- Mengelola informasi profil instansi.
- Mendukung proses kerja sama dan tindak lanjut penerimaan mahasiswa magang sesuai alur sistem.

## Alur Pengajuan Magang

SIMAGANG menyediakan dua jalur pengajuan:

| Jalur | Gambaran alur |
|---|---|
| **Reguler** | Mahasiswa memilih program yang tersedia, mengisi pengajuan, dan mengunggah dokumen persyaratan untuk diproses melalui tahapan pemeriksaan dan screening. |
| **Mandiri** | Mahasiswa mengajukan tempat magang secara mandiri dengan mengisi informasi instansi, posisi, periode, dan dokumen pendukung. Pengajuan diperiksa administrator sebelum diteruskan ke dosen pembimbing. |

Kedua jalur memiliki data pengajuan dan riwayat screening masing-masing agar proses reguler dan mandiri dapat dikelola secara terpisah.

## Teknologi

### Backend
- [Laravel 12](https://laravel.com/) — REST API.
- PHP 8.2 atau lebih baru.
- [Laravel Sanctum](https://laravel.com/docs/sanctum) — autentikasi token API.
- MySQL — basis data relasional.

### Frontend
- [Next.js 16](https://nextjs.org/) — framework React.
- [React 19](https://react.dev/).
- TypeScript.
- [Tailwind CSS 4](https://tailwindcss.com/) — styling antarmuka.

### AI Recommendation
- [Ollama](https://ollama.com/) untuk menjalankan model bahasa secara lokal.
- Model yang digunakan pada pengembangan rekomendasi saat ini: `qwen2.5:3b`.

## Struktur Repository

```text
Web-Project-Layanan-Magang/
├── Backend/       # Laravel REST API
│   ├── app/
│   ├── database/
│   ├── routes/
│   ├── storage/
│   └── composer.json
│
├── Frontend/      # Next.js application
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── public/
│   └── package.json
│
└── README.md
```

## Persyaratan

Pastikan perangkat sudah memiliki:

- PHP **8.2+** dan Composer.
- Node.js yang kompatibel dengan Next.js 16 (disarankan Node.js 20.9+).
- npm.
- MySQL.
- Git.

Ollama diperlukan jika ingin menjalankan fitur rekomendasi AI secara lokal.

## Instalasi dan Menjalankan Project

Project terdiri dari backend dan frontend yang dijalankan pada terminal terpisah.

### 1. Clone Repository

```bash
git clone https://github.com/Wannx98/Web-Project-Layanan-Magang.git
cd Web-Project-Layanan-Magang
```

### 2. Menyiapkan Backend Laravel

Masuk ke folder backend:

```bash
cd Backend
composer install
```

Salin file environment:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

**Linux / macOS**
```bash
cp .env.example .env
```

Buat application key:

```bash
php artisan key:generate
```

Buat database MySQL, misalnya dengan nama `layanan_magang`, lalu sesuaikan konfigurasi database pada file `.env`:

```env
APP_NAME=SIMAGANG
APP_ENV=local
APP_DEBUG=true
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=layanan_magang
DB_USERNAME=root
DB_PASSWORD=

FILESYSTEM_DISK=public
```

Jalankan migrasi:

```bash
php artisan migrate
```

Buat symbolic link untuk file upload:

```bash
php artisan storage:link
```

Jalankan backend:

```bash
php artisan serve
```

Secara default API Laravel tersedia di:

```text
http://127.0.0.1:8000
```

### 3. Menyiapkan Frontend Next.js

Buka terminal baru dari root repository:

```bash
cd Frontend
npm install
```

Buat file `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

Jalankan frontend:

```bash
npm run dev
```

Buka aplikasi melalui:

```text
http://localhost:3000
```

> **Catatan:** Pastikan backend dan frontend berjalan bersamaan. Jika alamat API atau port backend berbeda, sesuaikan `NEXT_PUBLIC_API_URL` dan konfigurasi CORS Laravel.

## Menjalankan Fitur Rekomendasi AI

Fitur rekomendasi AI menggunakan Ollama sebagai layanan model lokal. Pastikan Ollama sudah terpasang dan berjalan, kemudian unduh model yang digunakan:

```bash
ollama pull qwen2.5:3b
```

Pastikan model tersedia:

```bash
ollama list
```

Konfigurasi endpoint Ollama pada backend mengikuti konfigurasi yang digunakan oleh implementasi fitur rekomendasi di project.

## Autentikasi dan Hak Akses

SIMAGANG menggunakan Laravel Sanctum untuk autentikasi API. Sistem memiliki empat role utama:

| Role | Akses |
|---|---|
| Mahasiswa | Layanan dan pengajuan magang mahasiswa |
| Dosen | Screening dan pembimbingan mahasiswa |
| Admin | Pengelolaan serta verifikasi administrasi |
| Instansi | Layanan untuk mitra instansi |

Akun dibuat melalui proses registrasi sesuai jenis pengguna yang tersedia. Hak akses endpoint dibatasi berdasarkan role.

## Pengembangan

Kontribusi dan pengembangan lebih lanjut dapat dilakukan melalui branch terpisah:

```bash
git checkout -b feature/nama-fitur
```

Setelah perubahan selesai, jalankan pemeriksaan yang relevan sebelum membuat pull request.

Backend:

```bash
cd Backend
php artisan test
```

Frontend:

```bash
cd Frontend
npx tsc --noEmit
npm run build
```

## Status Project

SIMAGANG masih dalam tahap pengembangan. Fitur, alur bisnis, dan antarmuka dapat mengalami perubahan seiring proses implementasi dan pengujian.

## Keamanan

- Jangan mengunggah file `.env`, token, password, atau kredensial ke repository.
- Gunakan konfigurasi environment masing-masing untuk pengembangan lokal.
- Jangan gunakan `APP_DEBUG=true` pada lingkungan production.
- Validasi dan pembatasan akses tetap harus diterapkan di backend, bukan hanya di frontend.

## Lisensi

Project ini menggunakan lisensi MIT. Lihat file [LICENSE](LICENSE) apabila tersedia di repository.

---

<p align="center">
  Dikembangkan untuk mendukung digitalisasi layanan magang mahasiswa<br />
  <strong>SIMAGANG — UIN Syarif Hidayatullah Jakarta</strong>
</p>
