<?php

namespace App\Providers;

use App\Support\SessionUser;
use App\Support\TokenSession;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use RuntimeException;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        // Lazy loading, missing attributes, and discarded mass assignment throw outside production.
        Model::shouldBeStrict(! $this->app->isProduction());

        if ((int) config('warta.token_ttl') < 60 || (int) config('warta.posts_cache_ttl') < 1) {
            throw new RuntimeException('AUTH_TOKEN_TTL must be at least 60 and POSTS_CACHE_TTL at least 1.');
        }

        Auth::viaRequest('redis-token', fn (Request $request) => TokenSession::user($request->bearerToken()));

        // Plain permission checks from the session snapshot, e.g. Gate::authorize('permission', 'users.view').
        Gate::define('permission', fn (SessionUser $user, string $permission) => $user->hasPermission($permission));

        RateLimiter::for('auth', function (Request $request) {
            $email = $request->input('email');
            $email = is_string($email) ? mb_strtolower(trim($email)) : '';

            return [
                Limit::perMinute(5)->by('auth:'.$email.'|'.$request->ip()),
                Limit::perMinute(20)->by('auth-ip:'.$request->ip()),
            ];
        });

        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(120)->by('api:'.$request->user()?->getAuthIdentifier()));

        RateLimiter::for('resend', function (Request $request) {
            $email = $request->input('email');
            $email = is_string($email) ? mb_strtolower(trim($email)) : '';

            return [
                Limit::perHour(3)->by('resend:'.$email),
                Limit::perHour(10)->by('resend-ip:'.$request->ip()),
            ];
        });

        RateLimiter::for('writes', fn (Request $request) => Limit::perMinute(30)->by('writes:'.$request->user()?->getAuthIdentifier()));

        if (config('warta.log_queries')) {
            DB::listen(fn (QueryExecuted $query) => Log::info('SQL query executed', [
                'event' => 'db.query',
                'sql' => $query->sql,
                'durationMs' => $query->time,
            ]));
        }
    }
}
