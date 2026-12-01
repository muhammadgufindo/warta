<?php

namespace App\Http\Resources;

use App\Models\Post;
use App\Support\PostImage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Gate;

/**
 * @mixin Post
 */
class PostResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            // Lists carry a short excerpt; the detail, create, and update responses carry the body.
            'excerpt' => $this->whenHas('excerpt'),
            // Sanitized HTML (see App\Support\PostBody); safe to render as markup.
            'body' => $this->whenHas('body'),
            'status' => $this->status,
            // The cover (first image), present in lists; the full gallery only on single posts.
            'image' => PostImage::urls($this->image_path),
            'images' => $this->whenHas('images', fn (array $ids) => array_map(fn (string $id) => ['id' => $id, ...PostImage::urls($id)], $ids)),
            'author' => [
                'id' => $this->user_id,
                'name' => $this->author_name,
            ],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            // Evaluated from the session snapshot, without database queries.
            'can' => [
                'update' => Gate::allows('update', $this->resource),
                'delete' => Gate::allows('delete', $this->resource),
            ],
        ];
    }
}
