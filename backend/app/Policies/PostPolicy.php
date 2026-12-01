<?php

namespace App\Policies;

use App\Models\Permission;
use App\Models\Post;
use App\Support\SessionUser;
use Illuminate\Auth\Access\Response;

class PostPolicy
{
    public function viewAny(SessionUser $user): bool
    {
        return $user->hasPermission(Permission::POSTS_VIEW);
    }

    // Drafts are private to their author.
    public function view(SessionUser $user, Post $post): bool
    {
        return $user->hasPermission(Permission::POSTS_VIEW)
            && ($post->status !== Post::DRAFT || $post->user_id === $user->id);
    }

    public function create(SessionUser $user): bool
    {
        return $user->hasPermission(Permission::POSTS_CREATE);
    }

    // No role may edit another user's post.
    public function update(SessionUser $user, Post $post): Response
    {
        return $user->hasPermission(Permission::POSTS_UPDATE_OWN) && $post->user_id === $user->id
            ? Response::allow()
            : Response::deny('You can only edit your own posts.');
    }

    public function delete(SessionUser $user, Post $post): Response
    {
        $ownsPost = $post->user_id === $user->id && $user->hasPermission(Permission::POSTS_DELETE_OWN);

        return $ownsPost || $user->hasPermission(Permission::POSTS_DELETE_ANY)
            ? Response::allow()
            : Response::deny('You can only delete your own posts.');
    }
}
