# AGENTS.md

Aturan pengembangan **Warta**, aplikasi post untuk Technical Test Programmer 2026
PT Garuda Cyber Indonesia. Wajib diikuti semua developer dan coding agent.

Prinsip utama: **ringan, aman, eksplisit**. Setiap dependency, layer, dan file baru
harus punya alasan konkret.

## Bahasa

- Bahasa Indonesia untuk README, dokumentasi, teks UI, pesan validasi, email, dan
  laporan kerja.
- Bahasa Inggris untuk nama variable, function, class, tabel, kolom, endpoint, komentar
  kode, dan pesan error teknis API (403/404/500).
- Jelaskan asumsi bila requirement belum lengkap. Jangan mengubah kontrak API, schema,
  atau alur bisnis secara diam-diam.

## Requirement wajib (PDF technical test)

- Satu repository: `/backend` (Laravel) dan `/frontend` (Next.js App Router).
- UI memakai komponen DaisyUI.
- Auth token-based: `POST /api/register`, `POST /api/login` (mengembalikan token),
  `POST /api/logout`.
- Post CRUD, semua wajib login: `GET /api/posts` (pagination server-side, 10 per
  halaman), `GET /api/posts/{id}`, `POST /api/posts`, `PUT /api/posts/{id}`,
  `DELETE /api/posts/{id}`. Path dipakai persis, tanpa prefix versi.
- User hanya dapat mengedit dan menghapus post miliknya sendiri.
- Status code sesuai: `200`, `201`, `401`, `403`, `404`, `422` (plus `413`, `429`, `503`).
- MariaDB/MySQL, semua tabel lewat migration, `.env.example` tersedia.
- README berisi cara menjalankan tiap stack dan keputusan teknis.
- Docker Compose menjalankan seluruh stack.

## Struktur

```text
.
├── backend/                     Laravel 13, PHP 8.4
│   ├── app/Http/Controllers/Api AuthController, PostController, UserController
│   ├── app/Http/Middleware      ForceJsonResponse, SecurityHeaders, LogRequest
│   ├── app/Http/Requests        RegisterRequest, LoginRequest
│   ├── app/Http/Resources       PostResource
│   ├── app/Logging              JsonLineFormatter
│   ├── app/Mail                 NoticeMail (satu layout email transaksional)
│   ├── app/Models               User, Role, Permission, Post
│   ├── app/Policies             PostPolicy
│   ├── app/Support              TokenSession, SessionUser, PostCache, PostImage,
│   │                            EmailVerification, Turnstile
│   ├── database/migrations, database/seeders, lang/id, routes/api.php
│   └── Dockerfile, docker/      php-fpm alpine + entrypoint
├── frontend/                    Next.js 16, App Router, Bun
│   └── src/
│       ├── app/(auth)           login, register (split screen)
│       ├── app/(app)            shell (drawer), posts, admin/users
│       ├── app/logs             log publik (read-only)
│       ├── app/verify-email     tautan verifikasi email
│       ├── components/          komponen kecil yang dipakai ulang
│       ├── lib/                 api.ts (server-only), actions.ts, session.ts, log.ts …
│       └── proxy.ts             redirect optimistik + request ID (pengganti middleware)
├── docker/Caddyfile             satu pintu masuk
├── compose.yaml                 stack lengkap (+ Mailpit di profile `local`)
├── compose.production.yaml      override image GHCR untuk server
├── deploy/                      cd-agent.py + warta-cd.{service,timer} (deploy pull-based)
├── scripts/smoke_test.py        uji end-to-end
└── .github/workflows/ci-cd.yml  CI/CD
```

Jangan menambah folder atau layer tanpa kebutuhan nyata.

## Arsitektur: tanpa ceremony

- Tidak memakai Clean Architecture: tidak ada Repository, Service layer satu implementasi,
  DTO berantai, interface satu implementasi, atau file yang hanya meneruskan panggilan.
- Alur Laravel: Route → Controller → validasi (FormRequest atau `$request->validate`)
  → Policy/Gate → Model → Resource. Logika bersama kecil di `app/Support`.
- Validasi post dijalankan **setelah** cek 404 dan 403 agar urutan status 404 → 403 → 422.
- "Tanpa ceremony" bukan izin untuk nama tidak jelas, duplikasi, query tidak aman, atau
  error yang diabaikan.

## Dependency

- Backend hanya `laravel/framework` (+ `laravel/pint` dev). Redis lewat ekstensi
  **phpredis**, gambar lewat **GD** (WebP). Dilarang menambah package pihak ketiga
  (Sanctum, JWT, permission package, predis, image library, dsb.).
- Frontend runtime hanya `next`, `react`, `react-dom`, `server-only`. Dev: TypeScript,
  Tailwind 4, `@tailwindcss/postcss`, DaisyUI 5, `@types/*`. Dilarang axios, SWR/React
  Query, form library, zod, state manager, date library, icon package, auth library.
- Bun satu-satunya package manager frontend; hanya `bun.lock` yang di-commit.

## Database (MariaDB)

- Source of truth data permanen: users, roles, permissions, role_permission, posts.
- Semua primary key **UUIDv7** otomatis (`HasUuids`), kolom tipe `UUID` native. Insert
  massal wajib mengisi `Str::uuid7()` sendiri. Route memakai `whereUuid`.
- List diurutkan `created_at DESC, id DESC` (ada index), bukan berdasarkan UUID.
- Query berparameter saja; pilih kolom eksplisit; transaction untuk operasi atomik.
- Timestamp UTC.

## Redis (semua data sementara)

| Kebutuhan | Key (prefix `warta:`) | TTL |
| --- | --- | --- |
| Sesi token | `auth:session:<sha256(token)>` | `AUTH_TOKEN_TTL` |
| Index sesi per user | `auth:user:<uuid>` (SET) | ikut sesi terbaru |
| Token verifikasi email | `auth:verify:<sha256(token)>` | 24 jam, sekali pakai (`GETDEL`) |
| Token reset kata sandi | `auth:reset:<sha256(token)>` + `auth:reset-user:<uuid>` | 60 menit, sekali pakai; permintaan baru membatalkan yang lama |
| Rate limit | cache store Redis (`auth`, `api`, `writes`, `resend`) | window limiter |
| Cache post | `cache:posts:v<ver>:page:<n>` / `item:<uuid>` | `POSTS_CACHE_TTL` |
| Versi cache | `cache:posts:ver` (`INCR` setiap tulis) | tanpa TTL |

- Tidak ada tabel `sessions`, `cache`, `jobs`, `personal_access_tokens`.
- Kegagalan Redis tidak boleh menjadi authorization bypass (sesi → 401/503). Cache post
  boleh fallback ke MariaDB.

## Hindari N+1 (wajib)

- `Model::shouldBeStrict(! production)` aktif.
- List post: tepat 2 query saat cache miss (count + halaman dengan join penulis), 0 saat hit.
- Request terautentikasi: 0 query untuk identitas/role/permission (snapshot Redis).
- Hitungan relasi memakai `withCount` (subquery), bukan loop.
- Verifikasi jumlah query (general log MariaDB / `LOG_QUERIES=true`) sebelum menyatakan selesai.

## Authentication dan akun

- Token opaque `random_bytes(32)` base64url; Redis menyimpan hash SHA-256, bukan token.
- Guard `Auth::viaRequest('redis-token')`; identitas berupa `SessionUser` (tanpa query).
- Daftar → akun `member` belum terverifikasi; email verifikasi dikirim **setelah response**
  (`NoticeMail::sendAfterResponse`). Verifikasi → menunggu persetujuan admin. Login baru
  berhasil bila terverifikasi **dan** disetujui (`403` dengan `code` `EMAIL_NOT_VERIFIED`
  atau `ACCOUNT_PENDING_APPROVAL`, hanya setelah password benar).
- Login gagal: pesan generik dan dummy hash agar waktunya sama.
- Lupa kata sandi: jawaban generik, Turnstile (`action` `forgot`), rate limit `resend`; reset
  memakai aturan kata sandi yang sama, mencabut semua sesi, lalu mengirim email pemberitahuan.
- Cloudflare Turnstile di login, daftar, dan lupa kata sandi, diverifikasi di Laravel (`action` harus cocok).
  Nonaktif bila `TURNSTILE_SECRET_KEY` kosong (lokal/API testing).
- Hapus user atau ubah role → cabut semua sesi user (`TokenSession::revokeAll`).
- Kata sandi: min. 8, huruf besar + kecil, angka (`Password::min(8)->letters()->mixedCase()->numbers()`), maks. 72.
- Field `role`, `user_id`, `approved_*` tidak pernah diterima dari client.

## RBAC

| Permission | member | admin |
| --- | :---: | :---: |
| `posts.view`, `posts.create`, `posts.update.own`, `posts.delete.own` | ✓ | ✓ |
| `posts.delete.any` (moderasi) | | ✓ |
| `users.view`, `users.approve`, `users.delete` | | ✓ |

- Tidak ada role yang boleh mengedit post orang lain (sesuai PDF).
- Admin tidak dapat dihapus lewat halaman Pengguna (termasuk diri sendiri).
- Seeder idempotent; akun admin dari `ADMIN_*`, akun demo dari `DEMO_*` (`SEED_DEMO=true`).
- Menyembunyikan menu bukan pengganti authorization backend.

## Frontend

- Next.js sebagai BFF: token hanya di cookie `HttpOnly`, `SameSite=Lax`, `Secure` di
  produksi. Browser tidak memanggil Laravel langsung; `lib/api.ts` wajib `server-only`.
- Form memakai Server Action lewat `useActionForm` (tanpa reset otomatis, input tetap
  saat error, cegah double submit, tetap jalan tanpa JS). Error field dari 422 tampil di
  bawah field, dengan `aria-invalid`/`aria-describedby`.
- Gambar dikompres di browser (`lib/image.ts`: maks. 1600 px, WebP/JPEG) sebelum dikirim.
- Semua UI data punya loading, empty, error, success. Hapus wajib konfirmasi `modal`.
- Isi post dirender sebagai teks (escape React); dilarang `dangerouslySetInnerHTML`.
- Responsive mulai 360 px, keyboard-friendly, light mode saja.

## UI dan design system

Arah visual **editorial** ("Warta" = berita): halaman masuk seperti halaman depan surat kabar
(edisi bertanggal, wordmark serif besar, contoh judul), daftar post seperti indeks redaksi.
Pola layout mengikuti Gazpro (split screen, sidebar app shell) yang diterjemahkan ke DaisyUI.

- **Light mode saja** (`data-theme="warta"`, `color-scheme: light`); tidak ada tema gelap.
- Font via `next/font`: **Instrument Serif** (wordmark, judul halaman, judul post),
  **Geist** (UI dan isi), **Geist Mono** (tanggal, angka, meta).
- Token: primary `#0B5563`, accent `#8E3B6E`, ink `#10201F`, paper `#F7F8F6`, base-200
  `#F3F5F4`, base-300 `#DFE6E4`, `--color-muted` `#58625F` untuk semua teks sekunder (lolos
  AA 4,5:1). Jangan memakai `text-base-content/xx` untuk teks; pakai `text-muted`.
- Interaksi terlihat: tombol primary menggelap + naik 1 px, link bergaris bawah yang menebal,
  baris daftar ter-highlight. Gerak halus `animate-rise` dimatikan saat reduced motion.
- Skip link di setiap shell; tombol menu ponsel adalah `<button>`; akun ada di sidebar (bukan
  dropdown); Turnstile punya tinggi tetap 65 px.
- Tanpa aset raster/brand pihak lain; gambar OG digenerate `app/opengraph-image.tsx`.

## Gambar

- Validasi: `jpg,jpeg,png,webp`, maks. 4 MB, maks. 5000×5000 (dibaca dari header sebelum
  decode). SVG ditolak.
- Server re-encode dengan GD → `<uuid>.webp` (maks. 1600 px) + `<uuid>-thumb.webp` (480 px);
  EXIF dan payload tersisip terbuang. File lama dihapus saat diganti/dihapus.
- Caddy hanya melayani `/media/posts/<uuid>(-thumb).webp`; body maks. 6 MB (413 JSON).

## Log

- Format JSON satu baris seperti Gazpro: `timestamp`, `level`, `service`, `environment`,
  `event`, `message`, `requestId`, `request{method,path,...}`, `response{statusCode,...}`,
  `durationMs`. Key sensitif di-redact, string dibatasi, error SQL hanya SQLSTATE.
- Ditulis ke stdout dan file harian (`api-YYYY-MM-DD.log`, `web-YYYY-MM-DD.log`,
  `LOG_DAILY_DAYS`). `X-Request-Id` diteruskan Next.js → Laravel.
- Halaman `/logs` publik dan read-only; karena itu jangan pernah me-log token, kata sandi,
  cookie, isi body, atau tautan verifikasi.

## Docker dan deploy

- `compose.yaml`: MariaDB 11.8, Redis 7.4, backend (php-fpm), frontend (Node standalone),
  Caddy; Mailpit hanya di profile `local`. Semua service punya healthcheck dan batas
  `mem_limit`, `cpus`, `pids_limit`, serta `no-new-privileges`. Hanya Caddy yang dipublish.
- Backend menjalankan `migrate` + `db:seed` (idempotent) saat start bila `RUN_MIGRATIONS=true`.
- CI/CD: GitHub Actions memvalidasi, lalu build + push image GHCR bertag SHA
  (`GITHUB_TOKEN`). Server tidak dapat dijangkau dari GitHub, jadi deploy berjalan pull-based:
  `deploy/cd-agent.py` (salinan di `/opt/warta/cd-agent.py`, `warta-cd.timer` tiap 60 detik)
  menarik image commit terbaru `main`, cek label revisi, `compose up --wait`, rollback bila gagal.
  Job `verify-deploy` menunggu `/api/version` dan `/version` melaporkan SHA tersebut. Server tidak
  membangun image. Bila `deploy/cd-agent.py` atau unit systemd berubah, salin ulang ke server.

## Configuration dan secret

- Semua konfigurasi dari env; `.env` tidak pernah di-commit. `.env.example` hanya
  placeholder aman. Secret produksi hanya di `/opt/warta/.env` (mode 600).
- Frontend membaca `API_BASE_URL` dan `TURNSTILE_SITE_KEY` di server (tanpa `NEXT_PUBLIC_`).

## Verification

- Verifikasi pada stack yang benar-benar berjalan (MariaDB, Redis, Mailpit nyata), bukan
  mock. `scripts/smoke_test.py` menguji alur akun, CRUD, otorisasi, upload, cache, jumlah
  query, Redis, rate limit, dan halaman publik.
- UI diuji di browser nyata (desktop dan 375 px, light dan dark): validasi, upload, modal,
  console tanpa error, token tidak terbaca `document.cookie`.
- Jangan membuat unit test atau mock kecuali diminta. Jangan mengklaim selesai hanya dari
  lint/typecheck/build. Bila verifikasi live tidak bisa, laporkan blocker-nya.

## Definition of done

1. Requirement PDF terpenuhi; path endpoint persis.
2. Migration, seeder, dan `.env.example` lengkap.
3. Auth Redis, alur verifikasi/persetujuan, RBAC, dan ownership ditegakkan di backend.
4. Tidak ada N+1 (jumlah query terverifikasi).
5. UI memakai DaisyUI dan tema Warta.
6. Tidak ada dependency di luar daftar yang diizinkan.
7. `docker compose up` menjalankan stack dari nol; smoke test lulus.
8. README diperbarui bila kontrak atau cara menjalankan berubah.
9. Tidak ada secret, token, log sensitif, atau dead code yang ikut masuk.
