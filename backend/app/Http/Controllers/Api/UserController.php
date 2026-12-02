<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Support\Audit;
use App\Support\PostCache;
use App\Support\PostImage;
use App\Support\TokenSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

// Registered accounts: a public directory for every signed-in user, plus the admin view (email,
// status), role changes, and deletion.
class UserController extends Controller
{
    // Directory for any signed-in user: names, roles, post counts, and join dates; never emails.
    public function directory(Request $request): JsonResponse
    {
        Gate::authorize('permission', Permission::POSTS_VIEW);

        $validated = $request->validate([
            'page' => ['sometimes', 'integer', 'min:1', 'max:100000'],
            'q' => ['sometimes', 'nullable', 'string', 'max:100'],
        ]);
        $page = (int) ($validated['page'] ?? 1);
        $search = trim((string) ($validated['q'] ?? ''));

        // Two queries: the count and the page (role joined, post count as a subquery).
        $users = User::query()
            ->join('roles', 'roles.id', '=', 'users.role_id')
            ->select(['users.id', 'users.name', 'users.created_at', 'roles.code as role', 'roles.name as role_name'])
            ->whereNotNull('users.email_verified_at')
            ->when($search !== '', fn ($query) => $query->where('users.name', 'like', '%'.addcslashes($search, '%_\\').'%'))
            ->withCount('posts')
            ->orderByDesc('users.created_at')
            ->orderByDesc('users.id')
            ->paginate((int) config('warta.posts_per_page'), page: $page);

        return response()->json([
            'data' => array_map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'role' => $user->role,
                'role_name' => $user->role_name,
                'posts_count' => $user->posts_count,
                'created_at' => $user->created_at?->toIso8601String(),
            ], $users->items()),
            'meta' => [
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
                'from' => $users->firstItem(),
                'to' => $users->lastItem(),
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('permission', Permission::USERS_VIEW);

        $validated = $request->validate([
            'status' => ['sometimes', 'string', 'in:all,unverified,active'],
            'q' => ['sometimes', 'nullable', 'string', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1', 'max:100000'],
        ]);
        $status = $validated['status'] ?? 'all';
        $search = trim((string) ($validated['q'] ?? ''));

        // One query for the page (role joined, post count as a subquery) plus the count query.
        $query = User::query()
            ->join('roles', 'roles.id', '=', 'users.role_id')
            ->select(['users.id', 'users.name', 'users.email', 'users.email_verified_at', 'users.created_at', 'roles.code as role', 'roles.name as role_name'])
            ->withCount('posts')
            ->orderByDesc('users.created_at')
            ->orderByDesc('users.id');

        if ($search !== '') {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(fn ($where) => $where->where('users.name', 'like', $like)->orWhere('users.email', 'like', $like));
        }

        match ($status) {
            User::STATUS_UNVERIFIED => $query->whereNull('users.email_verified_at'),
            User::STATUS_ACTIVE => $query->whereNotNull('users.email_verified_at'),
            default => null,
        };

        /** @var LengthAwarePaginator $page */
        $page = $query->paginate((int) config('warta.posts_per_page'), page: (int) ($validated['page'] ?? 1));
        $currentUserId = $request->user()->id;
        $canChangeRoles = $request->user()->hasPermission(Permission::ROLES_MANAGE);

        return response()->json([
            'data' => array_map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'role_name' => $user->role_name,
                'status' => $user->status(),
                'posts_count' => $user->posts_count,
                'created_at' => $user->created_at?->toIso8601String(),
                'email_verified_at' => $user->email_verified_at?->toIso8601String(),
                'can' => [
                    'delete' => $user->role !== Role::ADMIN && $user->id !== $currentUserId,
                    // Nobody changes their own role, so there is always at least one admin.
                    'change_role' => $canChangeRoles && $user->id !== $currentUserId,
                ],
            ], $page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'from' => $page->firstItem(),
                'to' => $page->lastItem(),
                'status' => $status,
            ],
        ]);
    }

    public function updateRole(Request $request, string $user): JsonResponse
    {
        Gate::authorize('permission', Permission::ROLES_MANAGE);

        $model = User::query()
            ->join('roles', 'roles.id', '=', 'users.role_id')
            ->select(['users.id', 'users.role_id', 'roles.code as role'])
            ->where('users.id', $user)
            ->first() ?? abort(404);
        $code = $request->validate(['role' => ['required', 'string', Rule::exists('roles', 'code')]])['role'];

        if ($model->id === $request->user()->id) {
            Audit::record('user', 'role_changed', Audit::DENIED, ['type' => 'user', 'id' => $model->id], ['reason' => 'own_account']);

            return response()->json(['message' => __('auth.own_role'), 'code' => 'OWN_ROLE'], 403);
        }

        if ($model->role !== $code) {
            User::query()->whereKey($model->id)->update(['role_id' => Role::query()->where('code', $code)->value('id'), 'updated_at' => now()]);
            $sessions = TokenSession::refresh([$model->id]);
            Audit::record('user', 'role_changed', target: ['type' => 'user', 'id' => $model->id], metadata: ['from' => $model->role, 'to' => $code, 'sessionsRefreshed' => $sessions]);
        }

        return response()->json(['message' => 'Role updated.', 'data' => ['id' => $model->id, 'role' => $code]]);
    }

    public function destroy(Request $request, string $user): JsonResponse
    {
        Gate::authorize('permission', Permission::USERS_DELETE);

        $model = User::query()
            ->join('roles', 'roles.id', '=', 'users.role_id')
            ->select(['users.id', 'roles.code as role'])
            ->where('users.id', $user)
            ->first() ?? abort(404);

        if ($model->id === $request->user()->id || $model->role === Role::ADMIN) {
            Audit::record('user', 'deleted', Audit::DENIED, ['type' => 'user', 'id' => $model->id], ['reason' => 'admin_account']);

            return response()->json(['message' => 'Admin accounts cannot be deleted here.'], 403);
        }

        // Posts are removed by the foreign key cascade; their image files are removed here.
        $images = DB::transaction(function () use ($model) {
            $images = DB::table('post_images')->join('posts', 'posts.id', '=', 'post_images.post_id')
                ->where('posts.user_id', $model->id)->pluck('post_images.id')->all();
            User::query()->whereKey($model->id)->delete();

            return $images;
        });

        array_map(PostImage::delete(...), $images);
        TokenSession::revokeAll($model->id);
        PostCache::flush();
        Audit::record('user', 'deleted', target: ['type' => 'user', 'id' => $model->id], metadata: ['imagesDeleted' => count($images), 'sessionsRevoked' => true]);

        return response()->json(['message' => 'User deleted.']);
    }
}
