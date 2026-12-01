<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PostResource;
use App\Models\Post;
use App\Support\Audit;
use App\Support\PostBody;
use App\Support\PostCache;
use App\Support\PostImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Throwable;

class PostController extends Controller
{
    // Dimensions are read from the file header before decoding, which bounds GD memory use.
    private const IMAGE_RULE = ['file', 'mimes:jpg,jpeg,png,webp', 'max:4096', 'dimensions:min_width=1,min_height=1,max_width=5000,max_height=5000'];

    // Validated after the 404 and 403 checks, so status codes follow 404 > 403 > 422.
    private static function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:150'],
            // Rich text (HTML) from the editor or plain text from API clients; sanitized below.
            // A draft may be saved before it has a body.
            'body' => ['required_unless:status,'.Post::DRAFT, 'nullable', 'string', 'max:60000'],
            'status' => ['sometimes', 'string', 'in:'.Post::PUBLISHED.','.Post::DRAFT],
            'images' => ['sometimes', 'array', 'max:'.Post::MAX_IMAGES],
            'images.*' => self::IMAGE_RULE,
            // Single-image fields kept for older clients.
            'image' => ['nullable', ...self::IMAGE_RULE],
            'remove_images' => ['sometimes', 'array', 'max:'.Post::MAX_IMAGES],
            'remove_images.*' => ['string', 'uuid'],
            'remove_image' => ['sometimes', 'boolean'],
        ];
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Post::class);

        $validated = $request->validate([
            'page' => ['sometimes', 'integer', 'min:1', 'max:100000'],
            'q' => ['sometimes', 'nullable', 'string', 'max:100'],
            'mine' => ['sometimes', 'boolean'],
            'drafts' => ['sometimes', 'boolean'],
            'has_image' => ['sometimes', 'boolean'],
            'sort' => ['sometimes', 'string', 'in:newest,oldest,title'],
        ]);

        // Only filters that change the result; an all-default request uses the cached list.
        // Drafts are always limited to the viewer's own posts.
        $drafts = $request->boolean('drafts');
        $filters = array_filter([
            'q' => trim((string) ($validated['q'] ?? '')) ?: null,
            'author_id' => $request->boolean('mine') || $drafts ? $request->user()->id : null,
            'drafts' => $drafts ?: null,
            'has_image' => array_key_exists('has_image', $validated) ? $request->boolean('has_image') : null,
            'sort' => ($validated['sort'] ?? 'newest') !== 'newest' ? $validated['sort'] : null,
        ], fn ($value) => $value !== null);

        return PostResource::collection(PostCache::page((int) ($validated['page'] ?? 1), $filters));
    }

    public function show(Request $request, string $post): PostResource
    {
        $model = PostCache::find($post) ?? abort(404);

        // Someone else's draft does not exist as far as the viewer can tell.
        if ($model->status === Post::DRAFT && $model->user_id !== $request->user()->id) {
            abort(404);
        }

        Gate::authorize('view', $model);

        return new PostResource($model);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('create', Post::class);

        $data = $request->validate(self::rules());
        $status = $data['status'] ?? Post::PUBLISHED;
        $body = self::cleanBody($data['body'] ?? '', $status);
        $files = self::uploadedImages($request);

        if (count($files) > Post::MAX_IMAGES) {
            throw ValidationException::withMessages(['images' => __('validation.max.array', ['attribute' => __('validation.attributes.images'), 'max' => Post::MAX_IMAGES])]);
        }

        $user = $request->user();
        $stored = [];

        try {
            foreach ($files as $file) {
                $stored[] = PostImage::store($file);
            }

            $post = DB::transaction(function () use ($data, $body, $status, $stored, $user) {
                $post = new Post(['title' => $data['title'], 'body' => $body, 'excerpt' => PostBody::excerpt($body), 'status' => $status]);
                $post->user_id = $user->id;
                $post->image_path = $stored[0] ?? null;
                $post->save();
                self::insertImages($post->id, $stored, 0);

                return $post;
            });
        } catch (Throwable $e) {
            array_map(PostImage::delete(...), $stored);

            throw $e;
        }

        PostCache::flush();
        Audit::record('post', 'created', target: ['type' => 'post', 'id' => $post->id], metadata: ['status' => $status, 'imageCount' => count($stored)]);
        $post->setAttribute('author_name', $user->name);
        $post->setAttribute('images', $stored);

        return (new PostResource($post))->response()->setStatusCode(201);
    }

    // Multipart clients send POST with _method=PUT, because PHP does not parse multipart PUT bodies.
    public function update(Request $request, string $post): PostResource
    {
        // Mutations always read the current row from the database, never from the cache.
        $model = $this->findForWrite($post);

        Gate::authorize('update', $model);

        $data = $request->validate(self::rules());
        $previousStatus = $model->status;
        $status = $data['status'] ?? $model->status;
        $body = self::cleanBody($data['body'] ?? '', $status);

        $current = PostCache::imageIds($model->id);
        $remove = $request->boolean('remove_image') ? $current : array_values(array_intersect($current, $data['remove_images'] ?? []));
        $keep = array_values(array_diff($current, $remove));
        $files = self::uploadedImages($request);

        if (count($keep) + count($files) > Post::MAX_IMAGES) {
            throw ValidationException::withMessages(['images' => __('validation.max.array', ['attribute' => __('validation.attributes.images'), 'max' => Post::MAX_IMAGES])]);
        }

        $stored = [];

        try {
            foreach ($files as $file) {
                $stored[] = PostImage::store($file);
            }

            DB::transaction(function () use ($model, $data, $body, $status, $remove, $keep, $stored) {
                if ($remove !== []) {
                    DB::table('post_images')->where('post_id', $model->id)->whereIn('id', $remove)->delete();
                }
                self::insertImages($model->id, $stored, count($keep));

                $model->fill(['title' => $data['title'], 'body' => $body, 'excerpt' => PostBody::excerpt($body), 'status' => $status]);
                $model->image_path = $keep[0] ?? $stored[0] ?? null;
                $model->save();
            });
        } catch (Throwable $e) {
            array_map(PostImage::delete(...), $stored);

            throw $e;
        }

        // Files of removed images go only after the database no longer points at them.
        array_map(PostImage::delete(...), $remove);

        PostCache::flush();
        Audit::record('post', 'updated', target: ['type' => 'post', 'id' => $model->id], metadata: array_filter([
            'status' => $status,
            'statusChanged' => $previousStatus !== $status ? "{$previousStatus}->{$status}" : null,
            'imagesAdded' => count($stored),
            'imagesRemoved' => count($remove),
            'imageCount' => count($keep) + count($stored),
        ], fn ($value) => $value !== null));
        // Only the owner can update a post, so the author is the current user.
        $model->setAttribute('author_name', $request->user()->name);
        $model->setAttribute('images', [...$keep, ...$stored]);

        return new PostResource($model);
    }

    public function destroy(Request $request, string $post): JsonResponse
    {
        $model = $this->findForWrite($post);

        Gate::authorize('delete', $model);

        $images = PostCache::imageIds($model->id);
        $model->delete();

        array_map(PostImage::delete(...), $images);
        PostCache::flush();
        Audit::record('post', 'deleted', target: ['type' => 'post', 'id' => $model->id], metadata: [
            'imagesDeleted' => count($images),
            // Admins may delete other people's posts (moderation).
            'moderation' => $model->user_id !== $request->user()->id,
        ]);

        return response()->json(['message' => 'Post deleted.']);
    }

    /**
     * @return list<UploadedFile>
     */
    private static function uploadedImages(Request $request): array
    {
        $images = $request->file('images');
        $images = is_array($images) ? $images : [$images];
        $files = array_values(array_filter($images, fn ($file) => $file instanceof UploadedFile));

        if ($request->file('image') instanceof UploadedFile) {
            $files[] = $request->file('image');
        }

        return $files;
    }

    /**
     * @param  list<string>  $ids
     */
    private static function insertImages(string $postId, array $ids, int $startAt): void
    {
        if ($ids === []) {
            return;
        }

        $now = Carbon::now();
        DB::table('post_images')->insert(array_map(fn (string $id, int $index) => [
            'id' => $id,
            'post_id' => $postId,
            'position' => $startAt + $index,
            'created_at' => $now,
        ], $ids, array_keys($ids)));
    }

    // Sanitizes the body and checks the length of its readable text. Drafts may be empty.
    private static function cleanBody(string $input, string $status): string
    {
        $body = PostBody::sanitize($input);
        $length = mb_strlen(PostBody::text($body));

        if ($length === 0 && $status !== Post::DRAFT) {
            throw ValidationException::withMessages(['body' => __('validation.required', ['attribute' => __('validation.attributes.body')])]);
        }
        if ($length > PostBody::MAX_TEXT) {
            throw ValidationException::withMessages(['body' => __('validation.max.string', ['attribute' => __('validation.attributes.body'), 'max' => PostBody::MAX_TEXT])]);
        }

        return $body;
    }

    private function findForWrite(string $id): Post
    {
        return Post::query()
            ->select(['id', 'user_id', 'title', 'body', 'excerpt', 'image_path', 'status', 'created_at', 'updated_at'])
            ->find($id) ?? abort(404);
    }
}
