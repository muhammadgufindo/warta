<?php

namespace App\Support;

use App\Mail\NoticeMail;
use App\Models\User;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;

/**
 * Single-use password reset tokens in Redis (hash as key, 60 minute TTL). Requesting a new
 * link invalidates the previous one, so only the newest email works.
 */
final class PasswordReset
{
    private const KEY = 'auth:reset:';

    private const USER_KEY = 'auth:reset-user:';

    private const TTL = 3600;

    public static function send(User $user): void
    {
        $token = rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
        $hash = hash('sha256', $token);

        $previous = Redis::get(self::USER_KEY.$user->id);
        Redis::transaction(function ($redis) use ($previous, $hash, $user) {
            if (is_string($previous)) {
                $redis->del(self::KEY.$previous);
            }
            $redis->set(self::KEY.$hash, $user->id, ['EX' => self::TTL]);
            $redis->set(self::USER_KEY.$user->id, $hash, ['EX' => self::TTL]);
        });

        (new NoticeMail(
            mailSubject: 'Atur ulang kata sandi Warta',
            heading: "Halo {$user->name}",
            lines: [
                'Kami menerima permintaan untuk mengatur ulang kata sandi akun Warta Anda.',
                'Tekan tombol di bawah untuk membuat kata sandi baru. Setelah diganti, semua sesi yang sedang masuk akan dikeluarkan.',
            ],
            actionLabel: 'Buat kata sandi baru',
            actionUrl: rtrim((string) config('app.url'), '/').'/reset-password?token='.$token,
            footnote: 'Tautan berlaku 60 menit dan hanya bisa dipakai sekali. Abaikan email ini jika Anda tidak memintanya; kata sandi Anda tidak berubah.',
            notificationType: 'password_reset',
        ))->sendAfterResponse($user->email);
    }

    /**
     * Consumes a token and returns its user ID, or null when it is invalid, expired, or used.
     */
    public static function consume(string $token): ?string
    {
        if (preg_match('/^[A-Za-z0-9_-]{43}$/', $token) !== 1) {
            return null;
        }

        $hash = hash('sha256', $token);
        // GETDEL makes the token single-use even under concurrent requests.
        $userId = Redis::command('getdel', [self::KEY.$hash]);

        if (! is_string($userId) || ! Str::isUuid($userId)) {
            return null;
        }

        Redis::del(self::USER_KEY.$userId);

        return $userId;
    }
}
