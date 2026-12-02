<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Support\Audit;
use App\Support\TokenSession;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

// The Role and Permission pages: list, create, rename, regrant, and delete roles. Permissions
// themselves are defined in code (each one is checked somewhere), so they are listed, not created.
class RoleController extends Controller
{
    public function index(): JsonResponse
    {
        Gate::authorize('permission', Permission::ROLES_MANAGE);

        // Three queries: roles with their user count, their grants, and the permission list.
        $roles = Role::query()
            ->withCount('users')
            ->with('permissions:id,code')
            ->orderBy('created_at')
            ->orderBy('code')
            ->get(['id', 'code', 'name', 'created_at']);

        return response()->json([
            'data' => [
                'roles' => $roles->map(self::present(...))->all(),
                'permissions' => Permission::query()->orderBy('code')->get(['code', 'name'])->all(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('permission', Permission::ROLES_MANAGE);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'code' => ['required', 'string', 'regex:/^[a-z][a-z0-9_-]{1,49}$/', Rule::unique('roles', 'code')],
            ...self::permissionRules(required: false),
        ], ['code.regex' => __('auth.role_code')]);
        $codes = $data['permissions'] ?? [];

        try {
            $role = DB::transaction(function () use ($data, $codes) {
                $role = Role::query()->create(['code' => $data['code'], 'name' => trim($data['name'])]);
                $role->permissions()->sync(self::permissionIds($codes));

                return $role;
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['code' => __('validation.unique', ['attribute' => __('validation.attributes.code')])]);
        }

        Audit::record('role', 'created', target: ['type' => 'role', 'id' => $role->id], metadata: ['role' => $role->code, 'permissions' => $codes]);

        return response()->json(['message' => 'Role created.', 'data' => self::present($role->loadCount('users')->load('permissions:id,code'))], 201);
    }

    public function update(Request $request, string $role): JsonResponse
    {
        Gate::authorize('permission', Permission::ROLES_MANAGE);

        $model = Role::query()->with('permissions:id,code')->find($role, ['id', 'code', 'name', 'created_at']) ?? abort(404);
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:100'],
            ...self::permissionRules(required: true),
        ]);
        $codes = $data['permissions'];

        foreach ($model->lockedPermissions() as $locked) {
            if (! in_array($locked, $codes, true)) {
                Audit::record('role', 'updated', Audit::DENIED, ['type' => 'role', 'id' => $model->id], ['reason' => 'locked_permission', 'permission' => $locked]);

                throw ValidationException::withMessages(['permissions' => __('auth.locked_permission', ['permission' => $locked, 'role' => $model->name])]);
            }
        }

        $before = $model->permissions->pluck('code')->all();
        $added = array_values(array_diff($codes, $before));
        $removed = array_values(array_diff($before, $codes));
        $name = isset($data['name']) ? trim($data['name']) : $model->name;
        $renamed = $name !== '' && $name !== $model->name;

        if ($added !== [] || $removed !== [] || $renamed) {
            DB::transaction(function () use ($model, $codes, $name, $renamed) {
                $model->permissions()->sync(self::permissionIds($codes));
                if ($renamed) {
                    $model->name = $name;
                    $model->save();
                }
            });

            // Signed-in users of this role get the new grants (and name) on their next request.
            $sessions = TokenSession::refresh(User::query()->where('role_id', $model->id)->pluck('id')->all());
            Audit::record('role', 'updated', target: ['type' => 'role', 'id' => $model->id], metadata: array_filter([
                'role' => $model->code,
                'added' => $added,
                'removed' => $removed,
                'renamed' => $renamed ?: null,
                'sessionsRefreshed' => $sessions,
            ], fn ($value) => $value !== null));
        }

        return response()->json([
            'message' => 'Role updated.',
            'data' => self::present($model->loadCount('users')->load('permissions:id,code')),
        ]);
    }

    public function destroy(string $role): JsonResponse
    {
        Gate::authorize('permission', Permission::ROLES_MANAGE);

        $model = Role::query()->withCount('users')->find($role, ['id', 'code', 'name']) ?? abort(404);

        if ($model->isSystem()) {
            Audit::record('role', 'deleted', Audit::DENIED, ['type' => 'role', 'id' => $model->id], ['reason' => 'system_role']);

            return response()->json(['message' => __('auth.system_role'), 'code' => 'SYSTEM_ROLE'], 403);
        }

        $inUse = fn (int $count) => response()->json(['message' => __('auth.role_in_use', ['count' => $count]), 'code' => 'ROLE_IN_USE'], 409);

        if ($model->users_count > 0) {
            return $inUse($model->users_count);
        }

        try {
            $model->delete();
        } catch (QueryException) {
            // users.role_id restricts deletes, so a user who got this role meanwhile blocks it here.
            return $inUse(User::query()->where('role_id', $model->id)->count());
        }
        Audit::record('role', 'deleted', target: ['type' => 'role', 'id' => $model->id], metadata: ['role' => $model->code]);

        return response()->json(['message' => 'Role deleted.']);
    }

    /**
     * @return array<string, list<mixed>>
     */
    private static function permissionRules(bool $required): array
    {
        return [
            'permissions' => [$required ? 'present' : 'sometimes', 'array'],
            'permissions.*' => ['string', 'distinct', Rule::exists('permissions', 'code')],
        ];
    }

    /**
     * @param  list<string>  $codes
     * @return list<string>
     */
    private static function permissionIds(array $codes): array
    {
        return $codes === [] ? [] : Permission::query()->whereIn('code', $codes)->pluck('id')->all();
    }

    /**
     * @return array{id: string, code: string, name: string, system: bool, users_count: int, permissions: list<string>, locked: list<string>}
     */
    private static function present(Role $role): array
    {
        return [
            'id' => $role->id,
            'code' => $role->code,
            'name' => $role->name,
            'system' => $role->isSystem(),
            'users_count' => (int) $role->users_count,
            'permissions' => $role->permissions->pluck('code')->sort()->values()->all(),
            'locked' => $role->lockedPermissions(),
        ];
    }
}
