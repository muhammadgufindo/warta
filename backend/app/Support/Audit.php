<?php

namespace App\Support;

use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

/**
 * Audit trail in the Gazpro shape: one structured log line per security- or data-relevant action,
 * with category, action, outcome, actor, target, and metadata. Event names are
 * audit.<category>.<action>; failures and denials are warnings so they stand out in the log view.
 * Never pass raw emails or secrets: use accountRef() and maskEmail().
 */
final class Audit
{
    public const SUCCESS = 'success';

    public const FAILURE = 'failure';

    public const DENIED = 'denied';

    private const MESSAGES = [
        'authentication.user_registered' => 'User registered',
        'authentication.login_succeeded' => 'Login succeeded',
        'authentication.login_failed' => 'Login failed',
        'authentication.login_throttled' => 'Login throttled',
        'authentication.logout' => 'User logged out',
        'authentication.email_verified' => 'Email verified',
        'authentication.email_verification_failed' => 'Email verification failed',
        'authentication.verification_resend_requested' => 'Verification email requested again',
        'authentication.password_reset_requested' => 'Password reset requested',
        'authentication.password_reset_succeeded' => 'Password reset succeeded',
        'authentication.password_reset_failed' => 'Password reset failed',
        'authorization.permission_denied' => 'Permission denied',
        'security.rate_limited' => 'Request rate limited',
        'post.created' => 'Post created',
        'post.updated' => 'Post updated',
        'post.deleted' => 'Post deleted',
        'user.deleted' => 'User deleted',
        'user.role_changed' => 'User role changed',
        'role.created' => 'Role created',
        'role.updated' => 'Role updated',
        'role.deleted' => 'Role deleted',
    ];

    /**
     * @param  array{type: string, id?: string|null}|null  $target
     * @param  array<string, mixed>  $metadata
     */
    public static function record(string $category, string $action, string $outcome = self::SUCCESS, ?array $target = null, array $metadata = [], ?string $actorUserId = null): void
    {
        $key = "{$category}.{$action}";

        Log::log($outcome === self::SUCCESS ? 'info' : 'warning', self::MESSAGES[$key] ?? $key, array_filter([
            'event' => "audit.{$key}",
            'category' => $category,
            'action' => $action,
            'outcome' => $outcome,
            // hasUser() never resolves the guard, so auditing cannot hit Redis.
            'actorUserId' => $actorUserId ?? (Auth::hasUser() ? Auth::id() : null),
            'target' => $target,
            'metadata' => $metadata ?: null,
        ], fn ($value) => $value !== null));
    }

    /**
     * A stable, non-reversible reference for an email (as Gazpro does for failed logins), so
     * repeated attempts on one account can be correlated without logging the address.
     */
    public static function accountRef(string $email): string
    {
        return substr(hash_hmac('sha256', mb_strtolower(trim($email)), (string) config('app.key')), 0, 16);
    }

    // d***@warta.local
    public static function maskEmail(string $email): string
    {
        [$local, $domain] = array_pad(explode('@', $email, 2), 2, '');

        return mb_substr($local, 0, 1).'***@'.$domain;
    }
}
