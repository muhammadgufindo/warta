<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// Idempotent: safe to run on every deploy.
class RbacSeeder extends Seeder
{
    private const ROLES = [
        Role::MEMBER => 'Member',
        Role::ADMIN => 'Administrator',
    ];

    private const PERMISSIONS = [
        Permission::POSTS_VIEW => 'View posts',
        Permission::POSTS_CREATE => 'Create posts',
        Permission::POSTS_UPDATE_OWN => 'Update own posts',
        Permission::POSTS_DELETE_OWN => 'Delete own posts',
        Permission::POSTS_DELETE_ANY => 'Delete any post (moderation)',
        Permission::USERS_VIEW => 'View registered users',
        Permission::USERS_APPROVE => 'Approve registered users',
        Permission::USERS_DELETE => 'Delete registered users',
    ];

    private const GRANTS = [
        Role::MEMBER => [
            Permission::POSTS_VIEW,
            Permission::POSTS_CREATE,
            Permission::POSTS_UPDATE_OWN,
            Permission::POSTS_DELETE_OWN,
        ],
        Role::ADMIN => [
            Permission::POSTS_VIEW,
            Permission::POSTS_CREATE,
            Permission::POSTS_UPDATE_OWN,
            Permission::POSTS_DELETE_OWN,
            Permission::POSTS_DELETE_ANY,
            Permission::USERS_VIEW,
            Permission::USERS_APPROVE,
            Permission::USERS_DELETE,
        ],
    ];

    public function run(): void
    {
        DB::transaction(function () {
            $now = now();

            Role::query()->upsert(
                collect(self::ROLES)->map(fn ($name, $code) => ['id' => (string) Str::uuid7(), 'code' => $code, 'name' => $name, 'created_at' => $now, 'updated_at' => $now])->values()->all(),
                ['code'],
                ['name', 'updated_at'],
            );

            Permission::query()->upsert(
                collect(self::PERMISSIONS)->map(fn ($name, $code) => ['id' => (string) Str::uuid7(), 'code' => $code, 'name' => $name, 'created_at' => $now, 'updated_at' => $now])->values()->all(),
                ['code'],
                ['name', 'updated_at'],
            );

            $roleIds = Role::query()->pluck('id', 'code');
            $permissionIds = Permission::query()->pluck('id', 'code');

            $grants = [];
            foreach (self::GRANTS as $role => $permissions) {
                foreach ($permissions as $permission) {
                    $grants[] = ['role_id' => $roleIds[$role], 'permission_id' => $permissionIds[$permission]];
                }
            }

            DB::table('role_permission')->whereIn('role_id', $roleIds->values())->delete();
            DB::table('role_permission')->insert($grants);
        });
    }
}
