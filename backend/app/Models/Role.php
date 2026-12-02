<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Role extends Model
{
    // UUIDv7 primary key, generated on create (time-ordered, not guessable from URLs).
    use HasUuids;

    public const MEMBER = 'member';

    public const ADMIN = 'admin';

    // Seeded roles the code relies on (registration, admin guards); they cannot be deleted.
    public const SYSTEM = [self::ADMIN, self::MEMBER];

    // Grants a role must keep, so no admin can lock everyone out of the Role & izin page.
    public const LOCKED = [
        self::ADMIN => [Permission::ROLES_MANAGE],
    ];

    protected $fillable = ['code', 'name'];

    public function isSystem(): bool
    {
        return in_array($this->code, self::SYSTEM, true);
    }

    /**
     * @return list<string>
     */
    public function lockedPermissions(): array
    {
        return self::LOCKED[$this->code] ?? [];
    }

    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'role_permission');
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
