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
    // The list query returns the first 200 characters; end on a whole word with an ellipsis.
    private static function excerpt(string $text): string
    {
        $text = trim((string) preg_replace('/\s+/u', ' ', $text));

        if (mb_strlen($text) < 200) {
            return $text;
        }

        $cut = mb_substr($text, 0, (int) mb_strrpos($text, ' ') ?: 200);

        return rtrim($cut, " ,.;:-–—").'…';
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            // Lists carry a short excerpt; the detail, create, and update responses carry the body.
            'excerpt' => $this->whenHas('excerpt', fn (string $excerpt) => self::excerpt($excerpt)),
            'body' => $this->whenHas('body'),
            'image' => PostImage::urls($this->image_path),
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
