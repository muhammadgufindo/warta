<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

// Request authentication uses App\Support\SessionUser from Redis, so this model is only
// used for persistence and is not an Authenticatable.
class User extends Model
{
    // UUIDv7 primary key, generated on create (time-ordered, not guessable from URLs).
    use HasUuids;

    protected $fillable = ['name', 'email', 'password'];

    protected $hidden = ['password'];

    public const STATUS_UNVERIFIED = 'unverified';

    public const STATUS_PENDING = 'pending';

    public const STATUS_ACTIVE = 'active';

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'email_verified_at' => 'datetime',
            'approved_at' => 'datetime',
        ];
    }

    public function status(): string
    {
        return match (true) {
            $this->email_verified_at === null => self::STATUS_UNVERIFIED,
            $this->approved_at === null => self::STATUS_PENDING,
            default => self::STATUS_ACTIVE,
        };
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }
}
