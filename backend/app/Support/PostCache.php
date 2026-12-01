<?php

namespace App\Support;

use App\Models\Post;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\Cache;
use Throwable;

/**
 * Read-through Redis cache for post pages and post details.
 *
 * Every write bumps a version counter, so all cached entries become unreachable at once
 * without scanning or deleting keys; stale entries simply expire through their TTL.
 * When Redis is unavailable, reads fall back to PostgreSQL.
 */
final class PostCache
{
    private const VERSION_KEY = 'posts:ver';

    public static function page(int $page): LengthAwarePaginator
    {
        $perPage = (int) config('warta.posts_per_page');

        $data = self::remember("page:{$page}", function () use ($page, $perPage) {
            // Two queries: the total count and the page itself, with the author joined in.
            $paginator = self::query()
                ->selectRaw('left(posts.body, 200) as excerpt')
                ->orderByDesc('posts.created_at')
                ->orderByDesc('posts.id')
                ->paginate($perPage, page: $page);

            return [
                'total' => $paginator->total(),
                'rows' => array_map(fn (Post $post) => $post->getAttributes(), $paginator->items()),
            ];
        });

        return new LengthAwarePaginator(
            Post::hydrate($data['rows'])->all(),
            $data['total'],
            $perPage,
            $page,
            ['path' => Paginator::resolveCurrentPath()],
        );
    }

    public static function find(string $id): ?Post
    {
        $row = self::remember("item:{$id}", fn () => self::query()
            ->addSelect('posts.body')
            ->where('posts.id', $id)
            ->first()
            ?->getAttributes());

        return $row === null ? null : Post::hydrate([$row])->first();
    }

    public static function flush(): void
    {
        try {
            Cache::increment(self::VERSION_KEY);
        } catch (Throwable $e) {
            report($e);
        }
    }

    /**
     * @return Builder<Post>
     */
    private static function query(): Builder
    {
        return Post::query()
            ->join('users', 'users.id', '=', 'posts.user_id')
            ->select(Post::COLUMNS)
            ->addSelect('users.name as author_name');
    }

    private static function remember(string $key, Closure $load): mixed
    {
        try {
            $key = 'posts:v'.(int) Cache::get(self::VERSION_KEY, 0).':'.$key;
            $cached = Cache::get($key);
        } catch (Throwable $e) {
            report($e);

            return $load();
        }

        if ($cached !== null) {
            return $cached;
        }

        $value = $load();

        if ($value !== null) {
            try {
                Cache::put($key, $value, (int) config('warta.posts_cache_ttl'));
            } catch (Throwable $e) {
                report($e);
            }
        }

        return $value;
    }
}
