<?php

use App\Http\Middleware\ForceJsonResponse;
use App\Http\Middleware\LogRequest;
use App\Http\Middleware\SecurityHeaders;
use App\Support\Audit;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Caddy and the Next.js server run on private Docker networks in front of the API.
        $middleware->trustProxies(at: ['127.0.0.1', '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16']);
        $middleware->prepend(LogRequest::class);
        $middleware->api(prepend: [ForceJsonResponse::class], append: [SecurityHeaders::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(fn (Request $request) => $request->is('api/*') || $request->expectsJson());

        // Hide model class names that Laravel puts in the default not-found message.
        $exceptions->render(fn (NotFoundHttpException $e, Request $request) => $request->is('api/*')
            ? response()->json(['message' => 'Resource not found.'], 404)
            : null);

        // Audit records for refused requests; returning null keeps the normal JSON response.
        $exceptions->render(function (AccessDeniedHttpException $e, Request $request) {
            Audit::record('authorization', 'permission_denied', Audit::DENIED, metadata: [
                'method' => $request->method(),
                'path' => '/'.ltrim($request->route()?->uri() ?? 'unmatched', '/'),
            ]);

            return null;
        });

        $exceptions->render(function (ThrottleRequestsException $e, Request $request) {
            $path = '/'.ltrim($request->route()?->uri() ?? 'unmatched', '/');
            $login = $path === '/api/login';
            Audit::record($login ? 'authentication' : 'security', $login ? 'login_throttled' : 'rate_limited', Audit::DENIED, metadata: [
                'method' => $request->method(),
                'path' => $path,
                'retryAfter' => (int) ($e->getHeaders()['Retry-After'] ?? 0),
            ]);

            return null;
        });

        $exceptions->render(fn (RedisException $e, Request $request) => $request->is('api/*')
            ? response()->json(['message' => 'Service temporarily unavailable.'], 503)
            : null);
    })->create();
