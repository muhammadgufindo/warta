<?php

namespace App\Models;

use App\Support\RoleAccess;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

// Authenticated through Laravel Sanctum personal access tokens (auth:sanctum).
class User extends Authenticatable
{
    use HasApiTokens;

    // UUIDv7 primary key, generated on create (time-ordered, not guessable from URLs).
    use HasUuids;

    protected $fillable = ['name', 'email', 'password'];

    protected $hidden = ['password'];

    public const STATUS_UNVERIFIED = 'unverified';

    public const STATUS_ACTIVE = 'active';

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'email_verified_at' => 'datetime',
        ];
    }

    public function status(): string
    {
        return $this->email_verified_at === null ? self::STATUS_UNVERIFIED : self::STATUS_ACTIVE;
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }

    // Read from the role cache, so a change to the role's grants applies on the next request.
    public function hasPermission(string $permission): bool
    {
        return in_array($permission, RoleAccess::for($this->role_id)['permissions'], true);
    }

    /**
     * The signed-in user as the API returns it from login and /api/me.
     *
     * @return array{id: string, name: string, email: string, role: string, role_name: string, permissions: list<string>}
     */
    public function toAuthArray(): array
    {
        $access = RoleAccess::for($this->role_id);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $access['code'],
            'role_name' => $access['name'],
            'permissions' => $access['permissions'],
        ];
    }
}
