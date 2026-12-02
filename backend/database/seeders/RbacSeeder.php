<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use App\Support\TokenSession;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// Idempotent: safe to run on every deploy. Default grants are only added for roles and permissions
// that are new, so changes made on the Role & izin page survive later deploys.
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
        Permission::USERS_DELETE => 'Delete registered users',
        Permission::ROLES_MANAGE => 'Manage roles and permissions',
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
            Permission::USERS_DELETE,
            Permission::ROLES_MANAGE,
        ],
    ];

    public function run(): void
    {
        $grantedRoles = DB::transaction(function () {
            $now = now();
            $knownRoles = Role::query()->pluck('code')->all();
            $knownPermissions = Permission::query()->pluck('code')->all();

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
                    if (! in_array($role, $knownRoles, true) || ! in_array($permission, $knownPermissions, true)) {
                        $grants[] = ['role_id' => $roleIds[$role], 'permission_id' => $permissionIds[$permission]];
                    }
                }
            }

            DB::table('role_permission')->insertOrIgnore($grants);

            return array_values(array_unique(array_column($grants, 'role_id')));
        });

        // Users already signed in get the new grants without logging in again.
        if ($grantedRoles !== []) {
            TokenSession::refresh(DB::table('users')->whereIn('role_id', $grantedRoles)->pluck('id')->all());
        }
    }
}
