<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use App\Support\TokenSession;
use Illuminate\Database\Seeder;

// Creates the admin account from ADMIN_* settings, or promotes an existing account with that email.
class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $admin = config('warta.admin');

        if (blank($admin['email']) || blank($admin['password'])) {
            $this->command?->warn('ADMIN_EMAIL or ADMIN_PASSWORD is empty; skipping the admin account.');

            return;
        }

        if (mb_strlen($admin['password']) < 12) {
            throw new \RuntimeException('ADMIN_PASSWORD must be at least 12 characters.');
        }

        $roleId = Role::query()->where('code', Role::ADMIN)->value('id');
        $email = mb_strtolower($admin['email']);
        $user = User::query()->select(['id', 'role_id', 'email_verified_at', 'approved_at'])->where('email', $email)->first();

        if ($user === null) {
            $user = new User(['name' => $admin['name'], 'email' => $email, 'password' => $admin['password']]);
            $user->role_id = $roleId;
            $user->email_verified_at = now();
            $user->approved_at = now();
            $user->save();

            return;
        }

        if ($user->role_id !== $roleId || $user->approved_at === null) {
            $user->role_id = $roleId;
            $user->email_verified_at ??= now();
            $user->approved_at ??= now();
            $user->save();
            // Session snapshots carry the old permissions, so the user has to sign in again.
            TokenSession::revokeAll($user->id);
        }
    }
}
