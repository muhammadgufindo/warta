<?php

namespace Database\Seeders;

use App\Models\Post;
use App\Models\Role;
use App\Models\User;
use App\Support\PostCache;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// Demo member plus enough posts to show pagination. Runs only when SEED_DEMO=true and no posts exist.
class DemoSeeder extends Seeder
{
    private const TOPICS = [
        'Memulai Laravel 13 untuk REST API',
        'Kenapa token disimpan di Redis',
        'Menghindari N+1 query di Eloquent',
        'App Router Next.js dalam praktik',
        'Server Actions untuk form yang aman',
        'DaisyUI: komponen siap pakai di atas Tailwind',
        'RBAC sederhana dengan role dan permission',
        'Pagination server-side yang efisien',
        'Docker Compose untuk satu stack penuh',
        'Cache dengan versi: invalidasi tanpa SCAN',
        'Cookie HttpOnly untuk token di browser',
        'Rate limit login dengan Redis',
    ];

    public function run(): void
    {
        $demo = config('warta.demo');

        if (! $demo['enabled'] || Post::query()->exists()) {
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
                $user->approved_at = now();
                $user->save();
            }

            $now = now();
            $rows = [];
            foreach (self::TOPICS as $i => $title) {
                $at = $now->copy()->subHours(count(self::TOPICS) - $i);
                $rows[] = [
                    'id' => (string) Str::uuid7($at),
                    'user_id' => $user->id,
                    'title' => $title,
                    'body' => "Contoh post demo tentang \"{$title}\".\n\nPost ini dibuat oleh seeder agar halaman daftar langsung memiliki lebih dari satu halaman pagination. Silakan buat post sendiri, lalu coba ubah dan hapus.",
                    'created_at' => $at,
                    'updated_at' => $at,
                ];
            }

            Post::query()->insert($rows);
        });

        PostCache::flush();
    }
}
