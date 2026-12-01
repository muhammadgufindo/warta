<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\NoticeMail;
use App\Models\User;
use App\Support\Audit;
use App\Support\PasswordReset;
use App\Support\TokenSession;
use App\Support\Turnstile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class PasswordController extends Controller
{
    // Always answers the same way, so it cannot be used to find registered emails.
    public function forgot(Request $request): JsonResponse
    {
        $email = $request->validate(['email' => ['required', 'string', 'email:rfc', 'max:255']])['email'];

        Turnstile::verify($request, 'forgot');

        $user = User::query()
            ->select(['id', 'name', 'email'])
            ->where('email', mb_strtolower(trim($email)))
            ->first();

        if ($user !== null) {
            PasswordReset::send($user);
        }
        Audit::record('authentication', 'password_reset_requested', metadata: ['accountRef' => Audit::accountRef($email)]);

        return response()->json(['message' => 'If the email is registered, a reset link has been sent.']);
    }

    public function reset(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string', 'max:64'],
            // Same rules as sign-up; bcrypt only uses the first 72 bytes.
            'password' => ['required', 'string', 'max:72', 'confirmed', Password::min(8)->letters()->mixedCase()->numbers()],
        ]);

        $userId = PasswordReset::consume($data['token']);
        $user = $userId === null ? null : User::query()->select(['id', 'name', 'email', 'password'])->find($userId);

        if ($user === null) {
            Audit::record('authentication', 'password_reset_failed', Audit::FAILURE, metadata: ['reason' => 'invalid_or_expired_token']);

            throw ValidationException::withMessages(['token' => __('auth.reset_invalid')]);
        }

        $user->password = $data['password'];
        $user->save();

        // Anyone signed in with the old password is signed out.
        TokenSession::revokeAll($user->id);
        Audit::record('authentication', 'password_reset_succeeded', target: ['type' => 'user', 'id' => $user->id], metadata: ['sessionsRevoked' => true], actorUserId: $user->id);

        (new NoticeMail(
            mailSubject: 'Kata sandi Warta Anda telah diubah',
            heading: "Halo {$user->name}",
            lines: ['Kata sandi akun Warta Anda baru saja diubah dan semua sesi yang masuk telah dikeluarkan.', 'Jika bukan Anda yang mengubahnya, segera atur ulang kata sandi Anda.'],
            actionLabel: 'Masuk ke Warta',
            actionUrl: rtrim((string) config('app.url'), '/').'/login',
            notificationType: 'password_changed',
        ))->sendAfterResponse($user->email);

        return response()->json(['message' => 'Password updated.']);
    }
}
