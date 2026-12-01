<?php

namespace App\Support;

use App\Mail\NoticeMail;
use App\Models\User;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;

/**
 * Single-use email verification tokens kept in Redis (hash as key, 24 hour TTL).
 * Mail is sent after the response, so sign-up does not wait for SMTP.
 */
final class EmailVerification
{
    private const KEY = 'auth:verify:';

    private const TTL = 86400;

    public static function send(User $user): void
    {
        $token = rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
        Redis::set(self::KEY.hash('sha256', $token), $user->id, 'EX', self::TTL);

        $url = rtrim((string) config('app.url'), '/').'/verify-email?token='.$token;
        $name = $user->name;
        $email = $user->email;

        (new NoticeMail(
            mailSubject: 'Verifikasi email akun Warta',
            heading: "Halo {$name}, satu langkah lagi",
            lines: [
                'Terima kasih sudah mendaftar di Warta. Konfirmasi alamat email Anda dengan menekan tombol di bawah.',
                'Setelah email terverifikasi, admin akan meninjau akun Anda sebelum Anda dapat masuk.',
            ],
            actionLabel: 'Verifikasi email',
            actionUrl: $url,
            footnote: 'Tautan berlaku 24 jam. Abaikan email ini jika Anda tidak merasa mendaftar.',
        ))->sendAfterResponse($email);
    }

    /**
     * Consumes a token and returns its user ID, or null when it is invalid or expired.
     */
    public static function consume(string $token): ?string
    {
        if (preg_match('/^[A-Za-z0-9_-]{43}$/', $token) !== 1) {
            return null;
        }

        // GETDEL makes the token single-use even under concurrent requests.
        $userId = Redis::command('getdel', [self::KEY.hash('sha256', $token)]);

        return is_string($userId) && Str::isUuid($userId) ? $userId : null;
    }
}
