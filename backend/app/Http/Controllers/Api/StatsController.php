<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StatsController extends Controller
{
    // Dashboard numbers in one query; the user count only for users who can see the user list.
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();
        $canSeeUsers = $user->hasPermission(Permission::USERS_VIEW);

        $row = DB::query()->selectRaw(
            '(select count(*) from posts) as posts_total, (select count(*) from posts where user_id = ?) as my_posts'
            .($canSeeUsers ? ', (select count(*) from users) as users_total' : ''),
            [$user->id],
        )->first();

        return response()->json(['data' => [
            'posts_total' => (int) $row->posts_total,
            'my_posts' => (int) $row->my_posts,
            'users_total' => $canSeeUsers ? (int) $row->users_total : null,
        ]]);
    }
}
