# Warta

Aplikasi post sederhana untuk Technical Test Programmer 2026 PT Garuda Cyber Indonesia:
autentikasi, CRUD post dengan pagination server-side, dan UI DaisyUI. Backend berupa REST API
Laravel, frontend memakai Next.js App Router.

Demo: https://warta.anaverse.biz.id · Log publik: https://warta.anaverse.biz.id/logs

## Isi repository

```text
.
├── backend/              Laravel 13 (PHP 8.4) – REST API
├── frontend/             Next.js 16 (App Router) + Tailwind 4 + DaisyUI 5
├── docker/Caddyfile      satu pintu masuk: /api → php-fpm, /media → gambar, sisanya → Next.js
├── compose.yaml          seluruh stack: MariaDB, Redis, backend, frontend, Caddy (+ Mailpit lokal)
├── compose.production.yaml  override produksi: image GHCR per commit, tanpa build di server
├── deploy/               cd-agent.py + unit systemd (deploy pull-based di server)
├── scripts/smoke_test.py uji end-to-end
├── bruno/Warta API/      koleksi Bruno untuk menguji API
├── .github/workflows/    CI/CD GitHub Actions
└── AGENTS.md             aturan pengembangan
```

## Fitur

- **Auth (token-based)**: `POST /api/register`, `POST /api/login` (mengembalikan token),
  `POST /api/logout`.
- **Navigasi**: sidebar dengan menu Dashboard, Post, Pengguna, Log aplikasi; tombol Tulis post ada
  di header halaman Post.
  Dashboard (`/dashboard`) berisi ringkasan (grafik 14 hari), post terbaru, dan draf saya; `/posts`
  dan `/users` berupa data table dengan pencarian, filter, urutan, dan menu aksi per baris.
- **Post CRUD** (semua butuh login): `GET /api/posts` (10 per halaman, server-side; filter opsional
  `q`, `mine`, `drafts`, `has_image`, `sort`),
  `GET /api/posts/{id}`, `POST /api/posts`, `PUT /api/posts/{id}`, `DELETE /api/posts/{id}`.
  User hanya dapat mengubah dan menghapus post miliknya sendiri.
- **Gambar post**: hingga 6 per post (gambar pertama jadi sampul), pilih lewat klik atau tarik ke
  area unggah. Dikompres di browser (maks. 1600 px → WebP), lalu di-encode ulang oleh server
  menjadi WebP + thumbnail 480 px. Contoh nyata: PNG 13,2 MB → 458 KB.
- **Draf**: `status=draft` menyimpan post tanpa menerbitkannya (isi boleh kosong). Draf hanya
  terlihat oleh penulisnya (pengguna lain, termasuk admin, mendapat `404`) dan tidak masuk daftar
  umum; `GET /api/posts?drafts=1` menampilkan draf milik sendiri.
- **Form tulis/ubah** terbuka sebagai modal di atas dashboard (intercepting route Next.js; URL
  yang sama dibuka langsung tetap menjadi halaman penuh). Judul dan isi tersimpan otomatis ke
  `localStorage` saat mengetik dan ditawarkan untuk dipulihkan saat form dibuka lagi. Hapus selalu
  lewat dialog konfirmasi.
- **Akun baru**: daftar → klik tautan verifikasi di email → langsung masuk. Semua user bisa melihat
  direktori pengguna (`GET /api/users`, tanpa email); admin juga melihat email/status, bisa
  mengganti role, dan menghapus pengguna beserta post-nya.
- **Editor teks kaya** buatan sendiri (tanpa TinyMCE/library): judul, tebal, miring, garis bawah,
  coret, daftar, kutipan, kode, tautan, undo/redo. Server membangun ulang HTML dengan allowlist
  ketat (`App\Support\PostBody`, DOM bawaan PHP): tag/atribut lain dan tautan non-http(s) dibuang.
- **Lupa kata sandi**: `POST /api/password/forgot` (jawaban selalu sama, Turnstile, 3x/jam per
  email) mengirim tautan sekali pakai (60 menit); `POST /api/password/reset` menyimpan kata sandi
  baru, mencabut semua sesi, dan mengirim email pemberitahuan.
- **Cloudflare Turnstile** di login, daftar, dan lupa kata sandi (aktif bila kunci diisi).
- **RBAC**: role `member` dan `admin` dengan permission eksplisit. Menu **Role** untuk menambah
  role kustom, mengubah nama dan izin tiap role, serta menghapus role yang tidak dipakai; menu
  **Permission** menampilkan matriks permission × role. Role pengguna diganti dari halaman Pengguna.
  Semua perubahan langsung berlaku tanpa login ulang.
- **Log**: JSON satu baris per record ke stdout dan file harian (format Gazpro), termasuk audit
  trail (login, reset sandi, CRUD post, hapus user, permission ditolak, rate limit), status email,
  upload gambar, dan cek koneksi saat start. Halaman publik `/logs`: ringkasan, cari, filter,
  telusur per request ID, detail JSON, export CSV.
- **UI**: DaisyUI, satu tema light dari sistem tema Safarana (hijau-emas), Plus Jakarta Sans, responsif mulai 360 px,
  lolos axe tanpa pelanggaran serius, dan 404 yang benar untuk URL tak dikenal.

Status code: `200`, `201`, `401` (token tidak ada/invalid), `403` (bukan pemilik / email belum
diverifikasi), `404`, `422` (validasi), `413` (body terlalu besar), `429` (rate limit).

## Menjalankan dengan Docker Compose (disarankan)

Butuh Docker dengan Compose v2.

```bash
cp .env.example .env
# Isi nilai kosong. APP_KEY bisa dibuat dengan:
echo "base64:$(openssl rand -base64 32)"
docker compose up -d --build --wait
```

| Alamat | Isi |
| --- | --- |
| http://localhost:8080 | Aplikasi (UI) |
| http://localhost:8080/api | REST API |
| http://localhost:8080/logs | Log aplikasi |
| http://localhost:8025 | Mailpit: inbox email verifikasi (hanya lokal) |

Seeder membuat akun admin (`ADMIN_EMAIL`/`ADMIN_PASSWORD`) dan, bila `SEED_DEMO=true`, akun demo
(`DEMO_EMAIL`/`DEMO_PASSWORD`) beserta 12 post contoh. Kedua akun sudah terverifikasi.

Akun baru hasil daftar cukup membuka email verifikasi (di Mailpit saat lokal); tautannya sekaligus
membuat pengguna masuk.

Uji end-to-end terhadap stack yang berjalan (±2 menit):

```bash
python3 scripts/smoke_test.py http://127.0.0.1:8080 warta .env http://127.0.0.1:8025
```

## Menjalankan tanpa Docker

Butuh PHP 8.4 (ekstensi `pdo_mysql`, `redis`, `gd` dengan WebP), Composer, MariaDB 11 / MySQL 8,
Redis 7, dan Bun 1.3.

**Backend**

```bash
cd backend
cp .env.example .env          # isi DB_*, REDIS_*, ADMIN_*, MAIL_*
composer install
php artisan key:generate
php artisan migrate --seed
php artisan storage:link      # lalu set MEDIA_URL=http://localhost:8000/storage/posts
php artisan serve             # http://localhost:8000
```

**Frontend**

```bash
cd frontend
cp .env.example .env.local    # API_BASE_URL=http://localhost:8000
bun install
bun run dev                   # http://localhost:3000
```

## Contoh request API

```bash
TOKEN=$(curl -s -X POST localhost:8080/api/login -H 'Content-Type: application/json' \
  -d '{"email":"demo@warta.local","password":"<DEMO_PASSWORD>"}' | jq -r .data.token)

curl -s "localhost:8080/api/posts?page=1" -H "Authorization: Bearer $TOKEN"
curl -s -X POST localhost:8080/api/posts -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"title":"Halo","body":"Isi post"}'
curl -s -X POST localhost:8080/api/posts -H "Authorization: Bearer $TOKEN" \
  -F title=Bergambar -F body=Isi -F 'images[]=@foto1.jpg' -F 'images[]=@foto2.jpg'
curl -s -X POST localhost:8080/api/posts -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"title":"Belum selesai","body":"","status":"draft"}'
curl -s -X PUT localhost:8080/api/posts/<uuid> -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"title":"Diubah","body":"Isi baru"}'
curl -s -X DELETE localhost:8080/api/posts/<uuid> -H "Authorization: Bearer $TOKEN"
```

### Koleksi Bruno

Folder `bruno/Warta API` berisi koleksi [Bruno](https://www.usebruno.com) untuk semua endpoint,
lengkap dengan contoh 401/404/422 dan test otomatis. Buka folder itu di aplikasi Bruno, pilih
environment `local`, isi `password` dan `admin_password` (variabel rahasia, tidak ikut ter-commit),
lalu jalankan "Auth / Login": token tersimpan otomatis dan dipakai request lain.

Jalankan semuanya dari terminal (33 request, semua lulus terhadap `docker compose`):

```bash
cd "bruno/Warta API"
npx @usebruno/cli run --env local --env-var password=<DEMO_PASSWORD> --env-var admin_password=<ADMIN_PASSWORD>
```

"Verify email" dan "Reset password" butuh token dari email (lokal: Mailpit), isi ke `verify_token`
atau `reset_token`. Di environment `production`, login lewat API membutuhkan Cloudflare Turnstile;
masuk lewat browser lalu salin cookie `warta_token` ke variabel `token`.

Mengubah gambar lewat multipart memakai `POST /api/posts/{id}` dengan field `_method=PUT`,
karena PHP tidak mem-parse body multipart pada request PUT. Untuk JSON, `PUT` biasa tetap dipakai.
Gambar baru (`images[]`) ditambahkan di belakang; `remove_images[]=<id>` menghapus gambar
tertentu; total tetap maks. 6.

Turnstile hanya aktif bila `TURNSTILE_SECRET_KEY` diisi; biarkan kosong untuk menguji API lewat
curl atau Postman.

## Keputusan teknis

**Token di Redis, bukan Sanctum.** PDF *menyarankan* (tidak mewajibkan) Laravel Sanctum. Sanctum
adalah paket yang bagus dan aman, tetapi untuk kebutuhan aplikasi ini ada beberapa kelemahan nyata:

| | Sanctum (personal access token) | Token acak di Redis (dipakai di Warta) |
| --- | --- | --- |
| Query per request terautentikasi | Minimal 2 query (cari token di `personal_access_tokens`, lalu ambil user), plus **1 UPDATE** `last_used_at` setiap request | **0 query** database: satu `GET` ke Redis |
| Role & permission | Perlu query tambahan atau cache buatan sendiri | Sudah ada di snapshot sesi Redis |
| Kedaluwarsa token | Bawaannya **tidak pernah kedaluwarsa** (`expiration = null`); harus diatur dan dibersihkan terjadwal dengan `sanctum:prune-expired` | TTL bawaan Redis: token hilang sendiri, tanpa cron |
| Pertumbuhan data | Tabel token terus membesar; setiap login menambah baris | Tidak ada tabel; key kedaluwarsa sendiri |
| Cabut semua sesi user | `DELETE` baris token | Satu operasi atomik lewat set `auth:user:<id>` |
| Dependency | Paket tambahan, migration, konfigurasi guard/stateful domain | Hanya guard bawaan Laravel (`Auth::viaRequest`) dan Redis yang memang sudah dipakai untuk cache dan rate limit |
| Mode SPA cookie | Butuh konfigurasi CSRF, sesi, dan `stateful` domain | Tidak perlu: Next.js menjadi BFF dan menyimpan token di cookie `HttpOnly` |

Cara kerjanya:

1. Saat login, server membuat token **256-bit acak** (`random_bytes(32)`, base64url, 43 karakter).
   Token ini tidak bermakna dan tidak bisa ditebak; tidak ada data di dalamnya seperti pada JWT.
2. Redis menyimpan `auth:session:<sha256(token)>` berisi snapshot user (id, nama, email, role,
   permission) dengan **TTL** (`AUTH_TOKEN_TTL`, default 24 jam). Yang disimpan adalah **hash**
   token, sama seperti Sanctum, sehingga isi Redis yang bocor tidak bisa dipakai untuk masuk.
3. Setiap request: guard membaca header `Authorization: Bearer`, menolak format yang salah tanpa
   menyentuh Redis, lalu satu `GET` ke Redis. Tidak ada query database (terbukti di
   `scripts/smoke_test.py`: daftar post dari cache dan `/api/me` = 0 query).
4. Logout menghapus key; reset kata sandi atau penghapusan user mencabut **semua** sesi user itu
   lewat set `auth:user:<id>`. Ganti role atau izin role menulis ulang snapshot di sesi yang aktif
   (TTL tetap), jadi berlaku di request berikutnya tanpa login ulang.

Kenapa bukan JWT: JWT tidak bisa dicabut sebelum kedaluwarsa tanpa daftar blokir (yang ujungnya
butuh penyimpanan juga), dan isi payload-nya terbaca siapa pun. Token acak + Redis memberi
pencabutan instan dengan biaya yang sama kecilnya.

Konsekuensi yang sudah ditangani: Redis menjadi dependency wajib untuk autentikasi, sehingga
Redis berjalan dengan AOF (`appendonly yes`) agar sesi bertahan saat restart, memakai
`volatile-lru` agar hanya key ber-TTL yang bisa tergusur, dan bila Redis tidak bisa dihubungi API
menjawab `503` (gagal tertutup), bukan meloloskan request. Sanctum tetap pilihan tepat bila
aplikasi butuh token API jangka panjang dengan *abilities* yang dikelola pengguna sendiri
(misalnya token untuk integrasi pihak ketiga).

**Isi post sebagai HTML yang dibersihkan server.** Klien (editor maupun API) boleh mengirim HTML
atau teks biasa; server membangun ulang dokumen dari nol hanya dengan tag yang diizinkan, sehingga
frontend aman merender `body` sebagai markup. Kutipan daftar disimpan terpisah sebagai teks biasa.

**Next.js sebagai BFF.** Browser tidak pernah memegang token: Server Action menyimpan token di
cookie `HttpOnly`, `SameSite=Lax`, `Secure`, dan semua panggilan ke Laravel dilakukan dari server
Next.js. Tidak ada CORS terbuka dan token tidak bisa dicuri lewat XSS.

**Redis untuk semua data sementara.** Sesi, rate limit (login, daftar, kirim ulang email, tulis
post), token verifikasi email (sekali pakai lewat `GETDEL`), dan cache list/detail post. Cache
diinvalidasi dengan menaikkan nomor versi (`INCR`), bukan `SCAN` + hapus.

**Tanpa N+1.** `Model::shouldBeStrict()` aktif di luar produksi. List post = 2 query saat cache
kosong (count + halaman dengan join penulis) dan 0 query saat cache terisi; diverifikasi lewat
general log MariaDB di `scripts/smoke_test.py`. Halaman Pengguna memakai `withCount` (subquery).

**UUIDv7 untuk semua primary key**, digenerate otomatis oleh Eloquent (`HasUuids`): ID tidak bisa
ditebak dari URL dan tetap berurutan waktu sehingga index rapat. Kolom memakai tipe `UUID` native MariaDB.

**Arsitektur tanpa ceremony.** Controller → FormRequest/validasi → Policy → Model → Resource.
Tidak ada repository/service layer; logika bersama kecil ada di `app/Support`.

**Dependency minimal.** Backend hanya `laravel/framework` (Redis lewat ekstensi phpredis,
gambar lewat GD). Frontend hanya `next`, `react`, `react-dom`, `server-only`; tanpa axios,
form library, zod, atau icon package.

**Keamanan lain.** Re-encode gambar membuang EXIF/GPS dan payload tersisip; nama file UUID acak
dan Caddy hanya melayani pola nama itu. Validasi server menjadi sumber kebenaran; urutan status
404 → 403 → 422. Error SQL tidak pernah masuk log publik (hanya SQLSTATE). CSP, `nosniff`,
`X-Frame-Options`, dan rate limit aktif. Login gagal memakai pesan generik dan waktu yang sama
untuk email tidak terdaftar.

**Log** mengikuti format JSON satu baris (`timestamp`, `level`, `service`, `event`, `message`,
`requestId`, `request`, `response`, `durationMs`), ditulis ke stdout dan file harian
(`api-YYYY-MM-DD.log`, `web-YYYY-MM-DD.log`, disimpan 14 hari). `X-Request-Id` diteruskan dari
Next.js ke Laravel sehingga satu aksi bisa ditelusuri di kedua layanan.

## Kredit

Foto halaman masuk: [Aliona Zahrai di Unsplash](https://unsplash.com/photos/laptop-notebook-pencil-and-coffee-cup-on-a-white-desk-NKmOzkCZ1dg)
(Unsplash License, bebas dipakai), dikompres ke WebP 42 KB di `frontend/public/images/`.

## CI/CD

GitHub Actions (`.github/workflows/ci-cd.yml`) + agen deploy pull-based di server:

1. Setiap push/PR: validasi backend (`php -l`), frontend (`tsc`), dan konfigurasi deploy.
2. Push ke `main`: build image `linux/amd64` dengan buildx (cache GitHub Actions), push ke
   `ghcr.io/muhammadgufindo/warta/{backend,frontend}:<sha>` memakai `GITHUB_TOKEN`.
3. Server produksi tidak terbuka dari internet, jadi tidak ada SSH dari GitHub. Agen
   `deploy/cd-agent.py` (systemd timer tiap 60 detik) membaca HEAD `main`, menunggu kedua image
   tersedia, pull, mengecek label revisi dan platform, `docker compose up --wait`, dan rollback
   otomatis bila health check gagal.
4. Job terakhir `verify-deploy` menunggu `/api/version` dan `/version` di produksi melaporkan SHA
   commit tersebut, sehingga hasil deploy terlihat di tab Actions (environment `production`).

Server tidak membangun image. Semua container memiliki batas memori, CPU, dan PID.
