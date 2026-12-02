<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Support\Audit;
use App\Support\TokenSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

// The Role & izin page: every role with its grants, and saving the grants of one role.
class RoleController extends Controller
{
    public function index(): JsonResponse
    {
        Gate::authorize('permission', Permission::ROLES_MANAGE);

        // Three queries: roles with their user count, their grants, and the permission list.
        $roles = Role::query()
            ->withCount('users')
            ->with('permissions:id,code')
            ->orderBy('code')
            ->get(['id', 'code', 'name']);

        return response()->json([
            'data' => [
                'roles' => $roles->map(self::present(...))->all(),
                'permissions' => Permission::query()->orderBy('code')->get(['code', 'name'])->all(),
            ],
        ]);
    }

    public function update(Request $request, string $role): JsonResponse
    {
        Gate::authorize('permission', Permission::ROLES_MANAGE);

        $model = Role::query()->with('permissions:id,code')->find($role, ['id', 'code', 'name']) ?? abort(404);
        $codes = $request->validate([
            'permissions' => ['present', 'array'],
            'permissions.*' => ['string', 'distinct', Rule::exists('permissions', 'code')],
        ])['permissions'];

        foreach ($model->lockedPermissions() as $locked) {
            if (! in_array($locked, $codes, true)) {
                Audit::record('role', 'permissions_updated', Audit::DENIED, ['type' => 'role', 'id' => $model->id], ['reason' => 'locked_permission', 'permission' => $locked]);

                throw ValidationException::withMessages(['permissions' => __('auth.locked_permission', ['permission' => $locked, 'role' => $model->name])]);
            }
        }

        $before = $model->permissions->pluck('code')->all();
        $added = array_values(array_diff($codes, $before));
        $removed = array_values(array_diff($before, $codes));

        if ($added !== [] || $removed !== []) {
            DB::transaction(fn () => $model->permissions()->sync(Permission::query()->whereIn('code', $codes)->pluck('id')));

            // Signed-in users of this role get the new grants on their next request.
            $sessions = TokenSession::refresh(User::query()->where('role_id', $model->id)->pluck('id')->all());
            Audit::record('role', 'permissions_updated', target: ['type' => 'role', 'id' => $model->id], metadata: [
                'role' => $model->code,
                'added' => $added,
                'removed' => $removed,
                'sessionsRefreshed' => $sessions,
            ]);
        }

        return response()->json([
            'message' => 'Role updated.',
            'data' => self::present($model->loadCount('users')->load('permissions:id,code')),
        ]);
    }

    /**
     * @return array{id: string, code: string, name: string, users_count: int, permissions: list<string>, locked: list<string>}
     */
    private static function present(Role $role): array
    {
        return [
            'id' => $role->id,
            'code' => $role->code,
            'name' => $role->name,
            'users_count' => (int) $role->users_count,
            'permissions' => $role->permissions->pluck('code')->sort()->values()->all(),
            'locked' => $role->lockedPermissions(),
        ];
    }
}
