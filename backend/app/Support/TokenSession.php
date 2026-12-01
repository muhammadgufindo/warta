<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use RuntimeException;

/**
 * Opaque API tokens stored in Redis.
 *
 * Only the SHA-256 hash of a token is used as the key, so a Redis dump does not expose usable
 * tokens. Each user also has a set of their token hashes so all sessions can be revoked at once.
 */
final class TokenSession
{
    private const SESSION_KEY = 'auth:session:';

    private const USER_INDEX_KEY = 'auth:user:';

    /**
     * Issues a token for the user and stores a snapshot of their role and permissions.
     *
     * @return array{token: string, token_type: string, expires_in: int, user: array<string, mixed>}
     */
    public static function issue(User $user): array
    {
        // One query for the role code and every permission of that role.
        $rows = DB::table('roles')
            ->leftJoin('role_permission', 'role_permission.role_id', '=', 'roles.id')
            ->leftJoin('permissions', 'permissions.id', '=', 'role_permission.permission_id')
            ->where('roles.id', $user->role_id)
            ->orderBy('permissions.code')
            ->get(['roles.code as role', 'permissions.code as permission']);

        $role = $rows->first()?->role ?? throw new RuntimeException('User role does not exist.');

        $token = rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
        $tokenHash = hash('sha256', $token);
        $ttl = (int) config('warta.token_ttl');
        $issuedAt = Carbon::now('UTC');

        $snapshot = [
            'user_id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $role,
            'permissions' => $rows->pluck('permission')->filter()->values()->all(),
            'issued_at' => $issuedAt->toIso8601String(),
            'expires_at' => $issuedAt->addSeconds($ttl)->toIso8601String(),
        ];

        Redis::transaction(function ($redis) use ($snapshot, $tokenHash, $ttl, $user) {
            $redis->set(self::SESSION_KEY.$tokenHash, json_encode($snapshot, JSON_THROW_ON_ERROR), ['EX' => $ttl]);
            $redis->sAdd(self::USER_INDEX_KEY.$user->id, $tokenHash);
            $redis->expire(self::USER_INDEX_KEY.$user->id, $ttl);
        });

        return [
            'token' => $token,
            'token_type' => 'Bearer',
            'expires_in' => $ttl,
            'user' => self::toUser($snapshot, $tokenHash)->toArray(),
        ];
    }

    /**
     * Resolves the user of a bearer token, or null when the token is missing, malformed, or expired.
     */
    public static function user(?string $token): ?SessionUser
    {
        // Tokens are exactly 43 base64url characters; reject anything else without touching Redis.
        if ($token === null || preg_match('/^[A-Za-z0-9_-]{43}$/', $token) !== 1) {
            return null;
        }

        $tokenHash = hash('sha256', $token);
        $payload = Redis::get(self::SESSION_KEY.$tokenHash);

        if (! is_string($payload)) {
            return null;
        }

        $snapshot = json_decode($payload, true);

        return is_array($snapshot) ? self::toUser($snapshot, $tokenHash) : null;
    }

    public static function revoke(SessionUser $user): void
    {
        Redis::transaction(function ($redis) use ($user) {
            $redis->del(self::SESSION_KEY.$user->tokenHash);
            $redis->sRem(self::USER_INDEX_KEY.$user->id, $user->tokenHash);
        });
    }

    /**
     * Revokes every session of a user, e.g. after their role changes.
     */
    public static function revokeAll(string $userId): void
    {
        $tokenHashes = Redis::sMembers(self::USER_INDEX_KEY.$userId) ?: [];
        $keys = array_map(fn (string $hash) => self::SESSION_KEY.$hash, $tokenHashes);

        Redis::del(self::USER_INDEX_KEY.$userId, ...$keys);
    }

    /**
     * @param  array<string, mixed>  $snapshot
     */
    private static function toUser(array $snapshot, string $tokenHash): SessionUser
    {
        return new SessionUser(
            id: (string) $snapshot['user_id'],
            name: (string) $snapshot['name'],
            email: (string) $snapshot['email'],
            role: (string) $snapshot['role'],
            permissions: array_values(array_map('strval', (array) $snapshot['permissions'])),
            tokenHash: $tokenHash,
        );
    }
}
