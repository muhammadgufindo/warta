<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Post extends Model
{
    // UUIDv7 primary key, generated on create (time-ordered, not guessable from URLs).
    use HasUuids;

    protected $fillable = ['title', 'body', 'excerpt'];


    // Columns every post query selects. The author name is joined in as author_name.
    public const COLUMNS = ['posts.id', 'posts.user_id', 'posts.title', 'posts.image_path', 'posts.created_at', 'posts.updated_at'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
