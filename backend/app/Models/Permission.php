<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class Permission extends Model
{
    // UUIDv7 primary key, generated on create (time-ordered, not guessable from URLs).
    use HasUuids;

    public const POSTS_VIEW = 'posts.view';

    public const POSTS_CREATE = 'posts.create';

    public const POSTS_UPDATE_OWN = 'posts.update.own';

    public const POSTS_DELETE_OWN = 'posts.delete.own';

    public const POSTS_DELETE_ANY = 'posts.delete.any';

    public const USERS_VIEW = 'users.view';

    public const USERS_DELETE = 'users.delete';

    // Edit the grants of each role and change a user's role.
    public const ROLES_MANAGE = 'roles.manage';

    protected $fillable = ['code', 'name'];
}
