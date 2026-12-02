<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * The code, name, and permissions of a role, cached in Redis so authorization checks do not
 * query the database. Every write to a role or its grants calls forget().
 */
final class RoleAccess
{
    private const KEY = 'rbac:role:';

    /** @var array<string, array{code: string, name: string, permissions: list<string>}> */
    private static array $memo = [];

    /**
     * @return array{code: string, name: string, permissions: list<string>}
     */
    public static function for(string $roleId): array
    {
        return self::$memo[$roleId] ??= Cache::rememberForever(self::KEY.$roleId, function () use ($roleId) {
            // One query for the role and all of its permissions.
            $rows = DB::table('roles')
                ->leftJoin('role_permission', 'role_permission.role_id', '=', 'roles.id')
                ->leftJoin('permissions', 'permissions.id', '=', 'role_permission.permission_id')
                ->where('roles.id', $roleId)
                ->orderBy('permissions.code')
                ->get(['roles.code', 'roles.name', 'permissions.code as permission']);

            $role = $rows->first() ?? throw new RuntimeException('User role does not exist.');

            return [
                'code' => $role->code,
                'name' => $role->name,
                'permissions' => $rows->pluck('permission')->filter()->values()->all(),
            ];
        });
    }

    public static function forget(string ...$roleIds): void
    {
        foreach ($roleIds as $roleId) {
            unset(self::$memo[$roleId]);
            Cache::forget(self::KEY.$roleId);
        }
    }
}
