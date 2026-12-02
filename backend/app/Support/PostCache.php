<?php

namespace App\Support;

use App\Models\Post;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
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

    /**
     * One page of the list. The default list (no filters) is cached; filtered lists depend on the
     * search and the viewer, so they go to the database (still two queries).
     *
     * @param  array{q?: string, author_id?: string, has_image?: bool, sort?: string, drafts?: bool}  $filters
     */
    public static function page(int $page, array $filters = []): LengthAwarePaginator
    {
        $perPage = (int) config('warta.posts_per_page');

        $load = function () use ($page, $perPage, $filters) {
            // Two queries: the total count and the page itself, with the author joined in.
            $query = self::query()->addSelect('posts.excerpt');

            // Drafts only appear when their author asks for them (drafts implies author_id).
            $query->where('posts.status', ($filters['drafts'] ?? false) ? Post::DRAFT : Post::PUBLISHED);

            if (($filters['q'] ?? '') !== '') {
                // whereLike is case-insensitive (ILIKE on PostgreSQL).
                $like = '%'.addcslashes($filters['q'], '%_\\').'%';
                $query->where(fn (Builder $where) => $where->whereLike('posts.title', $like)->orWhereLike('posts.excerpt', $like));
            }
            if (isset($filters['author_id'])) {
                $query->where('posts.user_id', $filters['author_id']);
            }
            if (isset($filters['has_image'])) {
                $filters['has_image'] ? $query->whereNotNull('posts.image_path') : $query->whereNull('posts.image_path');
            }

            match ($filters['sort'] ?? 'newest') {
                'oldest' => $query->orderBy('posts.created_at')->orderBy('posts.id'),
                // lower(): A-Z order whatever the database collation is.
                'title' => $query->orderByRaw('lower(posts.title)')->orderBy('posts.id'),
                default => $query->orderByDesc('posts.created_at')->orderByDesc('posts.id'),
            };

            $paginator = $query->paginate($perPage, page: $page);

            return [
                'total' => $paginator->total(),
                'rows' => array_map(fn (Post $post) => $post->getAttributes(), $paginator->items()),
            ];
        };

        $data = $filters === [] ? self::remember("page:{$page}", $load) : $load();

        return new LengthAwarePaginator(
            Post::hydrate($data['rows'])->all(),
            $data['total'],
            $perPage,
            $page,
            ['path' => Paginator::resolveCurrentPath()],
        );
    }

    // One post with its gallery: two queries on a miss, none on a hit.
    public static function find(string $id): ?Post
    {
        $row = self::remember("item:{$id}", function () use ($id) {
            $attributes = self::query()->addSelect('posts.body')->where('posts.id', $id)->first()?->getAttributes();

            if ($attributes !== null) {
                $attributes['images'] = self::imageIds($id);
            }

            return $attributes;
        });

        return $row === null ? null : Post::hydrate([$row])->first();
    }

    /**
     * @return list<string>
     */
    public static function imageIds(string $postId): array
    {
        return DB::table('post_images')->where('post_id', $postId)->orderBy('position')->pluck('id')->all();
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
