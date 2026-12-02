<?php

namespace Database\Seeders;

use App\Models\Post;
use App\Models\Role;
use App\Models\User;
use App\Support\PostBody;
use App\Support\PostCache;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// Demo member plus enough short articles to show pagination. Runs only when SEED_DEMO=true.
// It creates the articles when no posts exist, and replaces the old placeholder text of
// earlier demo posts, so re-running it on every deploy is safe.
class DemoSeeder extends Seeder
{
    private const PLACEHOLDER_PREFIX = 'Contoh post demo';

    private const ARTICLES = [
        'Memulai Laravel 13 untuk REST API' => "Laravel 13 cukup ringkas untuk API murni: hapus route web dan view, lalu daftarkan routes/api.php di bootstrap/app.php. Satu baris shouldRenderJsonWhen memastikan setiap error, termasuk 401 dan 422, kembali sebagai JSON.\n\nUntuk validasi, FormRequest menjaga controller tetap pendek. Untuk otorisasi, Policy membaca siapa pemilik data. Tidak perlu repository atau service layer bila alurnya sederhana; controller, model, dan resource sudah cukup jelas.",
        'Kenapa token disimpan di Redis' => "Token acak 256-bit yang disimpan di Redis membuat setiap request terautentikasi tanpa query ke database. Redis cukup membaca satu key dan langsung mendapat nama, role, dan permission pengguna.\n\nYang disimpan sebagai key adalah hash SHA-256 dari token, bukan tokennya. Jadi bila isi Redis bocor, token tetap tidak bisa dipakai. Setiap sesi punya TTL, logout menghapus key, dan mengubah role mencabut seluruh sesi pengguna itu sekaligus.",
        'Menghindari N+1 query di Eloquent' => "N+1 terjadi ketika halaman daftar mengambil 10 post lalu menjalankan satu query lagi untuk penulis setiap post. Hasilnya 11 query untuk satu halaman.\n\nCukup gabungkan tabel penulis dengan join, atau muat relasinya sekaligus dengan with(). Aktifkan Model::shouldBeStrict() di development: lazy loading yang terlewat langsung menjadi error, bukan query diam-diam. Daftar post di Warta memakai dua query saat cache kosong dan nol query saat cache terisi.",
        'App Router Next.js dalam praktik' => "App Router membuat halaman menjadi Server Component secara default. Data diambil di server, HTML dikirim sudah berisi, dan JavaScript di browser hanya untuk bagian yang interaktif.\n\nRoute group seperti (auth) dan (app) memisahkan tata letak tanpa mengubah URL. File loading, error, dan not-found memberi setiap halaman keadaan memuat, gagal, dan tidak ditemukan tanpa kode tambahan.",
        'Server Actions untuk form yang aman' => "Server Action menjalankan fungsi di server langsung dari form. Token tidak pernah perlu menyentuh browser: Next.js membaca cookie HttpOnly lalu memanggil API atas nama pengguna.\n\nAgar isian tidak hilang saat validasi gagal, form dikirim lewat startTransition alih-alih reset otomatis React. Tombol dikunci selama proses berjalan, jadi klik ganda tidak membuat post ganda.",
        'DaisyUI: komponen siap pakai di atas Tailwind' => "DaisyUI menambahkan kelas komponen seperti btn, input, modal, dan drawer di atas Tailwind tanpa JavaScript tambahan. Tema didefinisikan sekali sebagai token warna, lalu dipakai di seluruh halaman.\n\nKarena komponennya berbasis CSS, ukuran bundel tetap kecil. Yang tersisa adalah memastikan setiap keadaan, mulai dari hover, fokus, nonaktif, hingga error, terlihat jelas dan lolos kontras.",
        'RBAC sederhana dengan role dan permission' => "Role adalah kumpulan permission, dan kode hanya memeriksa permission, tidak pernah nama role. Warta punya dua role bawaan, member dan admin, dan admin dapat membuat role lain.\n\nSemua pengguna hanya dapat mengubah dan menghapus post miliknya sendiri. Admin juga dapat melihat dan menghapus akun pengguna serta mengatur izin tiap role. Grant role di-cache di Redis, jadi perubahan izin langsung berlaku tanpa login ulang.",
        'Pagination server-side yang efisien' => "Pagination server-side berarti server hanya mengirim satu halaman data, misalnya 10 post, beserta total dan jumlah halaman. Browser tidak perlu memuat ribuan baris untuk menampilkan sepuluh.\n\nUrutkan dengan kolom yang punya index, misalnya created_at, agar database tidak menyortir seluruh tabel. Validasi nomor halaman di server; nilai seperti abc langsung dijawab 422.",
        'Docker Compose untuk satu stack penuh' => "Satu file compose menjalankan PostgreSQL, Redis, Laravel, Next.js, dan Caddy sekaligus. Setiap layanan punya healthcheck, sehingga docker compose up --wait baru selesai ketika semuanya benar-benar siap.\n\nBatasi memori, CPU, dan jumlah proses untuk setiap container. Hanya Caddy yang dibuka ke host; database dan Redis tetap di jaringan internal.",
        'Cache dengan versi: invalidasi tanpa SCAN' => "Menghapus cache satu per satu dengan SCAN lambat dan rawan terlewat. Cara yang lebih sederhana adalah menaruh nomor versi di setiap key, misalnya posts:v7:page:1.\n\nSetiap kali ada post baru, diubah, atau dihapus, nomor versi dinaikkan dengan INCR. Semua key lama otomatis tidak terpakai dan kedaluwarsa sendiri lewat TTL-nya.",
        'Cookie HttpOnly untuk token di browser' => "Token yang disimpan di localStorage bisa dibaca oleh skrip apa pun di halaman, termasuk skrip hasil serangan XSS. Cookie HttpOnly tidak bisa dibaca JavaScript sama sekali.\n\nTambahkan SameSite=Lax agar cookie tidak ikut pada permintaan lintas situs, dan Secure agar hanya dikirim lewat HTTPS. Browser cukup mengirim cookie; server Next.js yang meneruskannya ke API.",
        'Rate limit login dengan Redis' => "Tanpa rate limit, penyerang bisa mencoba ribuan kata sandi per menit. Dengan Redis, setiap percobaan menaikkan sebuah penghitung yang kedaluwarsa sendiri.\n\nWarta membatasi lima percobaan per menit untuk kombinasi email dan alamat IP, plus batas per IP. Pesan gagal dibuat sama untuk email yang tidak terdaftar dan kata sandi yang salah, sehingga tidak membocorkan email mana yang terdaftar.",
    ];

    public function run(): void
    {
        $demo = config('warta.demo');

        if (! $demo['enabled']) {
            return;
        }

        $this->refreshPlaceholders();

        if (Post::query()->exists()) {
            return;
        }

        if (blank($demo['email']) || blank($demo['password'])) {
            $this->command?->warn('DEMO_EMAIL or DEMO_PASSWORD is empty; skipping demo data.');

            return;
        }

        DB::transaction(function () use ($demo) {
            $email = mb_strtolower($demo['email']);
            $user = User::query()->select(['id'])->where('email', $email)->first();

            if ($user === null) {
                $user = new User(['name' => $demo['name'], 'email' => $email, 'password' => $demo['password']]);
                $user->role_id = Role::query()->where('code', Role::MEMBER)->value('id');
                $user->email_verified_at = now();
                $user->save();
            }

            $now = now();
            $rows = [];
            $count = count(self::ARTICLES);
            foreach (array_keys(self::ARTICLES) as $i => $title) {
                $at = $now->copy()->subHours($count - $i);
                $body = PostBody::fromPlainText(self::ARTICLES[$title]);
                $rows[] = [
                    'id' => (string) Str::uuid7($at),
                    'user_id' => $user->id,
                    'title' => $title,
                    'body' => $body,
                    'excerpt' => PostBody::excerpt($body),
                    'created_at' => $at,
                    'updated_at' => $at,
                ];
            }

            Post::query()->insert($rows);
        });

        PostCache::flush();
    }

    // Earlier versions seeded placeholder text; give those posts their article.
    private function refreshPlaceholders(): void
    {
        $updated = 0;
        foreach (self::ARTICLES as $title => $body) {
            $updated += Post::query()
                ->where('title', $title)
                ->where('body', 'like', self::PLACEHOLDER_PREFIX.'%')
                ->update(['body' => $html = PostBody::fromPlainText($body), 'excerpt' => PostBody::excerpt($html)]);
        }

        if ($updated > 0) {
            PostCache::flush();
        }
    }
}
