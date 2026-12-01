<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Cloudflare Turnstile check for sign-in and sign-up. Enabled when TURNSTILE_SECRET_KEY is set;
 * left unset for local development and API testing.
 */
final class Turnstile
{
    private const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

    public static function enabled(): bool
    {
        return filled(config('warta.turnstile_secret'));
    }

    public static function verify(Request $request, string $action): void
    {
        if (! self::enabled()) {
            return;
        }

        $token = $request->input('turnstile_token');

        if (! is_string($token) || $token === '' || strlen($token) > 2048 || ! self::passes($token, $action, $request->ip())) {
            throw ValidationException::withMessages(['turnstile_token' => __('validation.turnstile')]);
        }
    }

    private static function passes(string $token, string $action, ?string $ip): bool
    {
        try {
            $result = Http::asForm()->timeout(5)->connectTimeout(3)->post(self::VERIFY_URL, array_filter([
                'secret' => config('warta.turnstile_secret'),
                'response' => $token,
                'remoteip' => $ip,
            ]))->json();
        } catch (Throwable $e) {
            report($e);

            return false;
        }

        // The widget action must match, so a token from the sign-up form cannot sign in.
        $passed = ($result['success'] ?? false) === true && ($result['action'] ?? null) === $action;

        if (! $passed) {
            Log::warning('Turnstile verification failed', [
                'event' => 'auth.turnstile.failed',
                'action' => $action,
                'errorCodes' => $result['error-codes'] ?? [],
            ]);
        }

        return $passed;
    }
}
