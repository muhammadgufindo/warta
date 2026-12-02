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
- Auth token-based dengan **Laravel Sanctum**: `POST /api/register`, `POST /api/login`
  (mengembalikan token), `POST /api/logout`.
- Post CRUD, semua wajib login: `GET /api/posts` (pagination server-side, 10 per
  halaman), `GET /api/posts/{id}`, `POST /api/posts`, `PUT /api/posts/{id}`,
  `DELETE /api/posts/{id}`. Path dipakai persis, tanpa prefix versi.
- User hanya dapat mengedit dan menghapus post miliknya sendiri.
- Status code sesuai: `200`, `201`, `401`, `403`, `404`, `422` (plus `413`, `429`, `503`).
- PostgreSQL (PDF: MySQL atau PostgreSQL), semua tabel lewat migration, `.env.example` tersedia.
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
│   ├── app/Support              RoleAccess, PostCache, PostImage,
│   │                            EmailVerification, Turnstile
│   ├── database/migrations, database/seeders, lang/id, routes/api.php
│   └── Dockerfile, docker/      php-fpm alpine + entrypoint
├── frontend/                    Next.js 16, App Router, Bun
│   └── src/
│       ├── app/(auth)           login, register (split screen)
│       ├── app/(app)            shell (drawer), /dashboard, /posts (tabel + detail + form), /users,
│       │                        /logs (publik, read-only)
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

- Backend hanya `laravel/framework` dan `laravel/sanctum` (+ `laravel/pint` dev). Redis lewat
  ekstensi **phpredis**, gambar lewat **GD** (WebP). Dilarang menambah package pihak ketiga lain
  (JWT, permission package, predis, image library, dsb.).
- Frontend runtime hanya `next`, `react`, `react-dom`, `server-only`. Dev: TypeScript,
  Tailwind 4, `@tailwindcss/postcss`, DaisyUI 5, `@types/*`. Dilarang axios, SWR/React
  Query, form library, zod, state manager, date library, icon package, auth library.
- Bun satu-satunya package manager frontend; hanya `bun.lock` yang di-commit.

## Database (PostgreSQL 17)

- Source of truth data permanen: users, roles, permissions, role_permission, posts,
  personal_access_tokens (Sanctum, `uuidMorphs`).
- Semua primary key **UUIDv7** otomatis (`HasUuids`), kolom tipe `UUID` native. Insert
  massal wajib mengisi `Str::uuid7()` sendiri. Route memakai `whereUuid`.
- List diurutkan `created_at DESC, id DESC` (ada index), bukan berdasarkan UUID.
- Query berparameter saja; pilih kolom eksplisit; transaction untuk operasi atomik.
- Timestamp UTC.

## Redis (semua data sementara)

| Kebutuhan | Key (prefix `warta:`) | TTL |
| --- | --- | --- |
| Grant role | cache `rbac:role:<uuid>` (kode, nama, permission) | tanpa TTL, dihapus `RoleAccess::forget` setiap role/grant berubah |
| Token verifikasi email | `auth:verify:<sha256(token)>` | 24 jam, sekali pakai (`GETDEL`) |
| Token reset kata sandi | `auth:reset:<sha256(token)>` + `auth:reset-user:<uuid>` | 60 menit, sekali pakai; permintaan baru membatalkan yang lama |
| Rate limit | cache store Redis (`auth`, `api`, `writes`, `resend`) | window limiter |
| Cache post | `cache:posts:v<ver>:page:<n>` / `item:<uuid>` | `POSTS_CACHE_TTL` |
| Versi cache | `cache:posts:ver` (`INCR` setiap tulis) | tanpa TTL |

- Tidak ada tabel `sessions`, `cache`, `jobs`.
- Kegagalan Redis tidak boleh menjadi authorization bypass (cek permission → 503). Cache post
  boleh fallback ke PostgreSQL.

## Hindari N+1 (wajib)

- `Model::shouldBeStrict(! production)` aktif.
- List post: tepat 2 query saat cache miss (count + halaman dengan join penulis), 0 saat hit.
- Request terautentikasi: tepat 2 query Sanctum (token berdasarkan id, lalu user); role dan
  permission dari cache Redis (`RoleAccess`); `last_used_at` tidak ditulis (`sanctum.last_used_at=false`).
- Hitungan relasi memakai `withCount` (subquery), bukan loop.
- Verifikasi jumlah query (`log_statement = 'all'` PostgreSQL / `LOG_QUERIES=true`) sebelum menyatakan selesai.
- PostgreSQL: pencarian pakai `whereLike` (ILIKE, tidak peka huruf besar/kecil), urut judul pakai
  `lower(title)`, email selalu disimpan huruf kecil; id dari input wajib divalidasi `uuid` dulu.

## Authentication dan akun

- **Laravel Sanctum** personal access token (`auth:sanctum`, guard bawaan `sanctum`). Token
  `<id>|warta_<acak>`; tabel hanya menyimpan hash SHA-256. Tiap token punya `expires_at`
  (`AUTH_TOKEN_TTL`); token kedaluwarsa milik user dibersihkan saat login. Mode SPA cookie
  (`stateful`) dimatikan: Next.js server mengirim Bearer token.
- `User` (Authenticatable + `HasApiTokens`): `hasPermission()` dan `toAuthArray()` membaca
  `RoleAccess`, jadi perubahan role/grant berlaku di request berikutnya tanpa login ulang.
- Daftar → akun `member` belum terverifikasi; email verifikasi dikirim **setelah response**
  (`NoticeMail::sendAfterResponse`). Membuka tautan verifikasi = verifikasi **dan** masuk
  (token diterbitkan). Verifikasi dijalankan JavaScript halaman, bukan GET mentah, agar
  pemindai tautan email tidak memakai token. Login dengan password ditolak `403`
  `EMAIL_NOT_VERIFIED` (hanya setelah password benar) selama email belum diverifikasi.
- Tidak ada persetujuan admin (tidak diminta PDF); kolom `approved_*` dihapus lewat migration.
- Login gagal: pesan generik dan dummy hash agar waktunya sama.
- Lupa kata sandi: jawaban generik, Turnstile (`action` `forgot`), rate limit `resend`; reset
  memakai aturan kata sandi yang sama, mencabut semua sesi, lalu mengirim email pemberitahuan.
- Cloudflare Turnstile di login, daftar, dan lupa kata sandi, diverifikasi di Laravel (`action` harus cocok).
  Nonaktif bila `TURNSTILE_SECRET_KEY` kosong (lokal/API testing).
- Logout menghapus token yang dipakai (`currentAccessToken()->delete()`); hapus user atau reset
  kata sandi menghapus semua token user (`tokens()->delete()`).
- Kata sandi: min. 8, huruf besar + kecil, angka (`Password::min(8)->letters()->mixedCase()->numbers()`), maks. 72.
- Field `role`, `user_id`, `email_verified_at` tidak pernah diterima dari client.

## RBAC

| Permission | member | admin |
| --- | :---: | :---: |
| `posts.view`, `posts.create`, `posts.update.own`, `posts.delete.own` | ✓ | ✓ |
| `users.view`, `users.delete` | | ✓ |
| `roles.manage` (menu Role dan Permission, ganti role user) | | ✓ |

Tabel di atas adalah grant **default**. Dua menu di grup Sistem (butuh `roles.manage`):
- **Role** (`/roles`, `/roles/{id}`): daftar role (jumlah user, jumlah izin, bawaan/kustom), tambah
  role kustom (nama + kode `^[a-z][a-z0-9_-]{1,49}$`), ubah nama dan centang izin per role, hapus
  role kustom yang tidak dipakai. Role bawaan (`Role::SYSTEM`: admin, member) tidak bisa dihapus
  (403 `SYSTEM_ROLE`); role yang masih dipakai user ditolak (409 `ROLE_IN_USE`, FK `restrictOnDelete`).
- **Permission** (`/permissions`): matriks permission × role, read-only. Permission ditetapkan di
  kode (tiap kode dicek endpoint tertentu), jadi tidak dibuat dari UI; grant diubah di halaman Role.
- API: `GET|POST /api/admin/roles`, `PUT|DELETE /api/admin/roles/{id}` (`name`, `permissions: [kode]`),
  `PUT /api/admin/users/{id}/role` (`role: kode`, tombol Role di halaman Pengguna). Audit
  `role.created|updated|deleted` dan `user.role_changed`.
- `Role::LOCKED`: Admin selalu memegang `roles.manage` (422 bila dicabut), dan tidak ada yang bisa
  mengganti role akunnya sendiri (403 `OWN_ROLE`), jadi selalu ada admin yang bisa masuk ke halaman ini.
- `/api/me` dan login mengirim `role`, `role_name`, `permissions`; daftar user mengirim `role_name`.
- `RbacSeeder` hanya menyisipkan role dan grant default yang **baru** (nama role yang diganti admin
  tidak ditimpa), lalu mengosongkan cache `RoleAccess`, sehingga pilihan admin bertahan saat deploy.
- Tidak ada permission untuk mengedit post orang lain, jadi tidak ada role yang bisa melakukannya (sesuai PDF).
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
- Halaman error: `app/(app)/error.tsx` (di dalam shell), `app/error.tsx`, `app/global-error.tsx`,
  `not-found.tsx`; Caddy menyajikan `docker/errors/5xx.html` (refresh otomatis) saat Next.js/PHP
  mati atau restart, dan JSON 503 untuk `/api/*`.
- Semua UI data punya loading, empty, error, success. Hapus wajib konfirmasi `modal`.
- Tulis/ubah post memakai intercepting route (`app/(app)/@modal/(.)posts/...`) sehingga tampil
  sebagai modal; link pembukanya memakai `scroll={false}`. `@modal/[...catchAll]` mengembalikan
  `null` agar modal tertutup setelah redirect. Halaman penuh tetap ada untuk akses langsung.
- `PostForm` menyimpan judul + isi ke `localStorage` (`warta:draft:<new|edit:id>`), menawarkan
  pemulihan, dan membersihkannya saat submit (disimpan lagi bila submit gagal). Gambar tidak
  disimpan lokal. Tombol submit `name=status` membedakan `draft` dan `published`.
- Isi post (`body`) adalah HTML yang dibangun ulang server dengan allowlist (`PostBody`); hanya
  itu yang boleh dirender dengan `dangerouslySetInnerHTML`. Selain itu dilarang.
- Responsive mulai 360 px, keyboard-friendly, light mode saja.

## UI dan design system

Referensi: tata letak login dari shot Dribbble "Sign in & Sign up – Contractbook"; warna, sidebar, dan
dashboard mengikuti project Safarana.
Halaman masuk berupa kartu berbingkai di atas latar lilac: ilustrasi produk (mockup Warta dari
HTML/CSS) dengan kartu melayang di kiri, form di kanan. Animasi mengikuti prinsip opuscar: satu
timeline per adegan (masuk/daftar/lupa sandi) menentukan kapan tiap elemen muncul, deterministik.

- **Light mode saja** (`data-theme="warta"`, `color-scheme: light`); tidak ada tema gelap.
- Font: **Plus Jakarta Sans** via `next/font` untuk seluruh UI (tanpa serif).
- Warna dari sistem tema **Safarana** (`~/safarana`): token `--theme-*` (primary, primary-deep,
  accent, bg, muted, border) di `:root` `globals.css`, satu tema tetap: hijau #145143 + emas
  #BE945D, latar krem #F7F4EE. DaisyUI dan utility (`brand`, `gold`, `lilac`
  = latar, `muted`, `ink`) membaca token itu. Jangan menulis hex baru di komponen, dan jangan
  memakai `text-base-content/xx` untuk teks; pakai `text-muted`.
- Tema tidak bisa diganti pengguna (tidak ada pemilih tema). Status (success/warning/error/info)
  memakai warna semantik Safarana, bukan warna brand.
- Sidebar gelap ala Safarana (`.sidebar-surface`, `.sidebar-link` dengan garis aksen pada menu
  aktif), tombol Masuk tamu `btn-gold`. Input putih dengan border hangat, cincin primary saat fokus.
- Interaksi terlihat: tombol primary menggelap + naik 1 px, link bergaris bawah yang menebal,
  baris daftar ter-highlight. Gerak halus `animate-rise` dimatikan saat reduced motion.
- Skip link di setiap shell; tombol menu ponsel adalah `<button>`; sidebar ramping (tanpa tombol aksi; Tulis post ada di
  header halaman Post), grup Menu (Dashboard, Post, Pengguna) dan Sistem (Role dan Permission bila punya `roles.manage`, Log), baris akun di bawah; konten selebar layar. Turnstile `interaction-only`: kotaknya
  hanya tampil bila Cloudflare meminta klik.
- Daftar data memakai komponen `DataTable` (kartu, `ListToolbar`, kepala tabel, empty state,
  `Pagination`); halaman hanya menulis barisnya. Cari + filter di URL (server-side), menu aksi per
  baris (`dropdown`), dan dialog hapus di luar dropdown.
- Detail post: kolom artikel (judul, byline, `PostGallery` 2:1 dengan latar blur + penampil layar
  penuh, isi maks. 39rem, penutup) dan kolom samping (Tentang post, Post terbaru). Judul tab =
  judul post. Skeleton `loading.tsx` meniru tata letak halaman tujuannya.
- Pesan memakai komponen DaisyUI `alert` (status, error form, petunjuk validasi).
- Foto hanya dari sumber berlisensi bebas (Unsplash License), dikompres ke WebP di
  `public/images/` dan dicantumkan di README (Kredit). Gambar OG digenerate `app/opengraph-image.tsx`.

## Gambar

- Validasi: `jpg,jpeg,png,webp`, maks. 4 MB, maks. 5000×5000 (dibaca dari header sebelum
  decode). SVG ditolak.
- Server re-encode dengan GD → `<uuid>.webp` (maks. 1600 px) + `<uuid>-thumb.webp` (480 px);
  EXIF dan payload tersisip terbuang. File lama dihapus saat diganti/dihapus.
- Maks. 6 gambar per post (`Post::MAX_IMAGES`), tabel `post_images` (id = nama file, `position`);
  `posts.image_path` menyimpan sampul (gambar pertama) agar daftar tetap satu query.
- Caddy hanya melayani `/media/posts/<uuid>(-thumb).webp`; body maks. 30 MB (413 JSON); PHP
  `upload_max_filesize` 5 MB per file.

## Draf

- `posts.status` = `published` | `draft`. Draf boleh tanpa isi, hanya terlihat oleh penulisnya
  (selain penulis: 404, termasuk admin), tidak dihitung di statistik umum, dan tidak masuk cache
  daftar umum. `drafts=1` selalu dibatasi ke `author_id` pengguna saat ini.

## Log

- Format JSON satu baris seperti Gazpro: `timestamp`, `level`, `service`, `environment`,
  `event`, `message`, `requestId`, `request{method,path,...}`, `response{statusCode,...}`,
  `durationMs`. Key sensitif di-redact, string dibatasi, error SQL hanya SQLSTATE.
- Ditulis ke stdout dan file harian (`api-YYYY-MM-DD.log`, `web-YYYY-MM-DD.log`,
  `LOG_DAILY_DAYS`). `X-Request-Id` diteruskan Next.js → Laravel.
- Event selain HTTP (seperti Gazpro): audit `audit.<kategori>.<aksi>` lewat `App\Support\Audit`
  (field `category`, `action`, `outcome` success|failure|denied, `actorUserId`, `target`,
  `metadata`) untuk login berhasil/gagal/throttle, logout, daftar, verifikasi, reset sandi,
  permission ditolak, rate limit, CRUD post, hapus user; `email.delivery.succeeded|failed`
  (penerima disamarkan), `media.image.stored`, `startup.dependency.connected|connection_failed`
  (`php artisan warta:check-dependencies` di entrypoint). Email tidak pernah ditulis mentah:
  login gagal memakai `Audit::accountRef()` (HMAC), penerima memakai `Audit::maskEmail()`.
- Setiap aksi baru yang mengubah data atau menyangkut keamanan wajib memanggil `Audit::record`.
- Halaman `/logs` publik dan read-only, di dalam shell aplikasi (sidebar ringkas untuk tamu):
  ringkasan, cari, filter kategori/level/tanggal, telusur satu request di log API + web, detail
  JSON dengan salin request ID, pagination, export CSV (`/logs/export`, filter sama). Karena
  publik, jangan pernah me-log token, kata sandi, cookie, isi body, email, atau tautan verifikasi.

## Docker dan deploy

- `compose.yaml`: PostgreSQL 17, Redis 7.4, backend (php-fpm), frontend (Node standalone),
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

- Verifikasi pada stack yang benar-benar berjalan (PostgreSQL, Redis, Mailpit nyata), bukan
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
