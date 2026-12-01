<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PostResource;
use App\Models\Post;
use App\Support\PostCache;
use App\Support\PostBody;
use App\Support\PostImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Throwable;

class PostController extends Controller
{
    // Validated after the 404 and 403 checks, so status codes follow 404 > 403 > 422.
    private const RULES = [
        'title' => ['required', 'string', 'max:150'],
        // Rich text (HTML) from the editor or plain text from API clients; sanitized below.
        'body' => ['required', 'string', 'max:60000'],
        // Dimensions are read from the file header before decoding, which bounds GD memory use.
        'image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096', 'dimensions:min_width=1,min_height=1,max_width=5000,max_height=5000'],
        'remove_image' => ['sometimes', 'boolean'],
    ];

    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Post::class);

        $validated = $request->validate(['page' => ['sometimes', 'integer', 'min:1', 'max:100000']]);

        return PostResource::collection(PostCache::page((int) ($validated['page'] ?? 1)));
    }

    public function show(string $post): PostResource
    {
        $model = PostCache::find($post) ?? abort(404);

        Gate::authorize('view', $model);

        return new PostResource($model);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('create', Post::class);

        $data = $request->validate(self::RULES);

        $user = $request->user();
        $image = $request->hasFile('image') ? PostImage::store($request->file('image')) : null;

        $body = self::cleanBody($data['body']);
        $post = new Post(['title' => $data['title'], 'body' => $body, 'excerpt' => PostBody::excerpt($body)]);
        $post->user_id = $user->id;
        $post->image_path = $image;

        try {
            $post->save();
        } catch (Throwable $e) {
            PostImage::delete($image);

            throw $e;
        }

        PostCache::flush();
        $post->setAttribute('author_name', $user->name);

        return (new PostResource($post))->response()->setStatusCode(201);
    }

    // Multipart clients send POST with _method=PUT, because PHP does not parse multipart PUT bodies.
    public function update(Request $request, string $post): PostResource
    {
        // Mutations always read the current row from PostgreSQL, never from the cache.
        $model = $this->findForWrite($post);

        Gate::authorize('update', $model);

        $data = $request->validate(self::RULES);

        $oldImage = $model->image_path;
        $newImage = $request->hasFile('image') ? PostImage::store($request->file('image')) : null;

        $body = self::cleanBody($data['body']);
        $model->fill(['title' => $data['title'], 'body' => $body, 'excerpt' => PostBody::excerpt($body)]);

        if ($newImage !== null) {
            $model->image_path = $newImage;
        } elseif ($request->boolean('remove_image')) {
            $model->image_path = null;
        }

        try {
            $model->save();
        } catch (Throwable $e) {
            PostImage::delete($newImage);

            throw $e;
        }

        if ($model->image_path !== $oldImage) {
            PostImage::delete($oldImage);
        }

        PostCache::flush();
        // Only the owner can update a post, so the author is the current user.
        $model->setAttribute('author_name', $request->user()->name);

        return new PostResource($model);
    }

    public function destroy(string $post): JsonResponse
    {
        $model = $this->findForWrite($post);

        Gate::authorize('delete', $model);

        $model->delete();

        PostImage::delete($model->image_path);
        PostCache::flush();

        return response()->json(['message' => 'Post deleted.']);
    }

    // Sanitizes the body and checks the length of its readable text.
    private static function cleanBody(string $input): string
    {
        $body = PostBody::sanitize($input);
        $length = mb_strlen(PostBody::text($body));

        if ($length === 0) {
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
            ->select(['id', 'user_id', 'title', 'body', 'image_path', 'created_at', 'updated_at'])
            ->find($id) ?? abort(404);
    }
}
