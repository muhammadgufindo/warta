<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\NoticeMail;
use App\Models\Permission;
use App\Models\Post;
use App\Models\Role;
use App\Models\User;
use App\Support\PostCache;
use App\Support\PostImage;
use App\Support\TokenSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

// Admin review of registered accounts: list, approve, and delete.
class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('permission', Permission::USERS_VIEW);

        $validated = $request->validate([
            'status' => ['sometimes', 'string', 'in:all,unverified,pending,active'],
            'page' => ['sometimes', 'integer', 'min:1', 'max:100000'],
        ]);
        $status = $validated['status'] ?? 'pending';

        // One query for the page (role joined, post count as a subquery) plus the count query.
        $query = User::query()
            ->join('roles', 'roles.id', '=', 'users.role_id')
            ->select(['users.id', 'users.name', 'users.email', 'users.email_verified_at', 'users.approved_at', 'users.created_at', 'roles.code as role'])
            ->withCount('posts')
            ->orderByDesc('users.created_at')
            ->orderByDesc('users.id');

        match ($status) {
            User::STATUS_UNVERIFIED => $query->whereNull('users.email_verified_at'),
            User::STATUS_PENDING => $query->whereNotNull('users.email_verified_at')->whereNull('users.approved_at'),
            User::STATUS_ACTIVE => $query->whereNotNull('users.approved_at')->whereNotNull('users.email_verified_at'),
            default => null,
        };

        /** @var LengthAwarePaginator $page */
        $page = $query->paginate((int) config('warta.posts_per_page'), page: (int) ($validated['page'] ?? 1));
        $currentUserId = $request->user()->id;

        return response()->json([
            'data' => array_map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'status' => $user->status(),
                'posts_count' => $user->posts_count,
                'created_at' => $user->created_at?->toIso8601String(),
                'email_verified_at' => $user->email_verified_at?->toIso8601String(),
                'approved_at' => $user->approved_at?->toIso8601String(),
                'can' => [
                    'approve' => $user->status() === User::STATUS_PENDING,
                    'delete' => $user->role !== Role::ADMIN && $user->id !== $currentUserId,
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

    public function approve(Request $request, string $user): JsonResponse
    {
        Gate::authorize('permission', Permission::USERS_APPROVE);

        $model = User::query()->select(['id', 'name', 'email', 'email_verified_at', 'approved_at'])->find($user) ?? abort(404);

        if ($model->email_verified_at === null) {
            return response()->json(['message' => 'The email address is not verified yet.', 'code' => 'EMAIL_NOT_VERIFIED'], 422);
        }

        if ($model->approved_at === null) {
            $model->approved_at = now();
            $model->approved_by = $request->user()->id;
            $model->save();

            $loginUrl = rtrim((string) config('app.url'), '/').'/login';
            (new NoticeMail(
                mailSubject: 'Akun Warta Anda sudah disetujui',
                heading: "Selamat datang, {$model->name}",
                lines: ['Admin sudah menyetujui akun Anda. Sekarang Anda dapat masuk dan mulai menulis post.'],
                actionLabel: 'Masuk ke Warta',
                actionUrl: $loginUrl,
            ))->sendAfterResponse($model->email);
        }

        return response()->json(['message' => 'User approved.', 'data' => ['id' => $model->id, 'status' => $model->status()]]);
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
            return response()->json(['message' => 'Admin accounts cannot be deleted here.'], 403);
        }

        // Posts are removed by the foreign key cascade; their image files are removed here.
        $images = DB::transaction(function () use ($model) {
            $images = Post::query()->where('user_id', $model->id)->whereNotNull('image_path')->pluck('image_path')->all();
            User::query()->whereKey($model->id)->delete();

            return $images;
        });

        array_map(PostImage::delete(...), $images);
        TokenSession::revokeAll($model->id);
        PostCache::flush();

        return response()->json(['message' => 'User deleted.']);
    }
}
