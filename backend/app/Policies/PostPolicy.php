<?php

namespace App\Policies;

use App\Models\Permission;
use App\Models\Post;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class PostPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission(Permission::POSTS_VIEW);
    }

    // Drafts are private to their author.
    public function view(User $user, Post $post): bool
    {
        return $user->hasPermission(Permission::POSTS_VIEW)
            && ($post->status !== Post::DRAFT || $post->user_id === $user->id);
    }

    public function create(User $user): bool
    {
        return $user->hasPermission(Permission::POSTS_CREATE);
    }

    // No role may edit another user's post.
    public function update(User $user, Post $post): Response
    {
        return $user->hasPermission(Permission::POSTS_UPDATE_OWN) && $post->user_id === $user->id
            ? Response::allow()
            : Response::deny('You can only edit your own posts.');
    }

    // Same rule as editing: only the author, whatever the role (as the brief requires).
    public function delete(User $user, Post $post): Response
    {
        return $user->hasPermission(Permission::POSTS_DELETE_OWN) && $post->user_id === $user->id
            ? Response::allow()
            : Response::deny('You can only delete your own posts.');
    }
}
