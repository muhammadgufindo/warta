<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\Role;
use App\Models\User;
use App\Support\EmailVerification;
use App\Support\TokenSession;
use App\Support\Turnstile;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class AuthController extends Controller
{
    // Checked when the email is unknown, so unknown emails and wrong passwords take the same time.
    private const DUMMY_HASH = '$2y$12$oC9bAaqR7IOdHevfKZuA8OHutCYTn1khYQLvC.9YwHnamfHNjIKXm';

    /**
     * Creates an unverified, unapproved account and emails a verification link.
     * No token is issued: the user can sign in after verifying and being approved by an admin.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        Turnstile::verify($request, 'register');

        $roleId = Role::query()->where('code', Role::MEMBER)->value('id')
            ?? throw new RuntimeException('The member role is not seeded.');

        // The role is always assigned by the server, never taken from the request.
        $user = new User($request->safe()->only(['name', 'email', 'password']));
        $user->role_id = $roleId;

        try {
            $user->save();
        } catch (UniqueConstraintViolationException) {
            // Two concurrent registrations with the same email.
            throw ValidationException::withMessages(['email' => __('validation.unique', ['attribute' => __('validation.attributes.email')])]);
        }

        EmailVerification::send($user);

        return response()->json([
            'message' => 'Account created. Check your email to verify it.',
            'data' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'status' => User::STATUS_UNVERIFIED],
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        Turnstile::verify($request, 'login');

        $user = User::query()
            ->select(['id', 'role_id', 'name', 'email', 'password', 'email_verified_at', 'approved_at'])
            ->where('email', $request->validated('email'))
            ->first();

        $passwordMatches = Hash::check($request->validated('password'), $user?->password ?? self::DUMMY_HASH);

        if ($user === null || ! $passwordMatches) {
            throw ValidationException::withMessages(['email' => __('auth.failed')]);
        }

        // The account state is only revealed after the password is proven.
        return match ($user->status()) {
            User::STATUS_UNVERIFIED => response()->json(['message' => __('auth.unverified'), 'code' => 'EMAIL_NOT_VERIFIED'], 403),
            User::STATUS_PENDING => response()->json(['message' => __('auth.pending'), 'code' => 'ACCOUNT_PENDING_APPROVAL'], 403),
            default => response()->json(['data' => TokenSession::issue($user)]),
        };
    }

    public function verifyEmail(Request $request): JsonResponse
    {
        $token = $request->validate(['token' => ['required', 'string', 'max:64']])['token'];
        $userId = EmailVerification::consume($token);
        $user = $userId === null ? null : User::query()->select(['id', 'email_verified_at', 'approved_at'])->find($userId);

        if ($user === null) {
            throw ValidationException::withMessages(['token' => __('auth.verify_invalid')]);
        }

        if ($user->email_verified_at === null) {
            $user->email_verified_at = now();
            $user->save();
        }

        return response()->json(['message' => 'Email verified.', 'data' => ['status' => $user->status()]]);
    }

    // Always answers the same way, so it cannot be used to find registered emails.
    public function resendVerification(Request $request): JsonResponse
    {
        $email = $request->validate(['email' => ['required', 'string', 'email:rfc', 'max:255']])['email'];

        $user = User::query()
            ->select(['id', 'name', 'email', 'email_verified_at'])
            ->where('email', mb_strtolower(trim($email)))
            ->whereNull('email_verified_at')
            ->first();

        if ($user !== null) {
            EmailVerification::send($user);
        }

        return response()->json(['message' => 'If the account still needs verification, a new email has been sent.']);
    }

    public function logout(Request $request): JsonResponse
    {
        TokenSession::revoke($request->user());

        return response()->json(['message' => 'Logged out.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['data' => $request->user()->toArray()]);
    }
}
