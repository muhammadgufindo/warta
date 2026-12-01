<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class StatsController extends Controller
{
    private const DAYS = 14;

    // Dashboard numbers in two queries: the totals, and posts per day for the last 14 days.
    public function __invoke(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $totals = DB::query()->selectRaw(
            "(select count(*) from posts where status = 'published') as posts_total,"
            ." (select count(*) from posts where user_id = ? and status = 'published') as my_posts,"
            ." (select count(*) from posts where user_id = ? and status = 'draft') as my_drafts,"
            ." (select count(*) from posts where status = 'published' and image_path is not null) as posts_with_image,"
            .' (select count(*) from users where email_verified_at is not null) as users_total',
            [$userId, $userId],
        )->first();

        $since = Carbon::now('UTC')->startOfDay()->subDays(self::DAYS - 1);
        $perDay = DB::table('posts')
            ->selectRaw('date(created_at) as day, count(*) as total')
            ->where('status', 'published')
            ->where('created_at', '>=', $since)
            ->groupByRaw('date(created_at)')
            ->pluck('total', 'day');

        $daily = [];
        for ($i = 0; $i < self::DAYS; $i++) {
            $day = $since->copy()->addDays($i)->toDateString();
            $daily[] = ['date' => $day, 'count' => (int) ($perDay[$day] ?? 0)];
        }

        return response()->json(['data' => [
            'posts_total' => (int) $totals->posts_total,
            'my_posts' => (int) $totals->my_posts,
            'my_drafts' => (int) $totals->my_drafts,
            'posts_with_image' => (int) $totals->posts_with_image,
            'users_total' => (int) $totals->users_total,
            'posts_daily' => $daily,
        ]]);
    }
}
