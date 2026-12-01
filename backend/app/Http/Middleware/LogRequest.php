<?php

namespace App\Http\Middleware;

use App\Logging\JsonLineFormatter;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

/**
 * Assigns a request ID (reusing a valid X-Request-Id from the Next.js server) and writes one
 * structured log line per request. Bodies, headers, and query values are never logged.
 */
class LogRequest
{
    public const HEADER = 'X-Request-Id';

    public function handle(Request $request, Closure $next): Response
    {
        $supplied = $request->headers->get(self::HEADER);
        $requestId = is_string($supplied) && Str::isUuid($supplied) ? strtolower($supplied) : (string) Str::uuid();

        $request->attributes->set('request_id', $requestId);
        Log::shareContext(['requestId' => $requestId]);

        $startedAt = hrtime(true);
        $response = $next($request);
        $response->headers->set(self::HEADER, $requestId);

        // Health checks run every few seconds and would drown out real traffic.
        if ($request->is('up')) {
            return $response;
        }

        $status = $response->getStatusCode();
        $exception = property_exists($response, 'exception') ? $response->exception : null;
        $failed = $status >= 400;

        Log::log($status >= 500 ? 'error' : ($failed ? 'warning' : 'info'), $failed ? "HTTP request failed with status {$status}" : 'API request completed', [
            'event' => $failed ? 'http.request.failed' : 'http.request.completed',
            'error' => $status >= 500 && $exception !== null ? JsonLineFormatter::error($exception) : null,
            // hasUser() never resolves the guard, so logging cannot hit Redis or fail.
            'userId' => Auth::hasUser() ? Auth::id() : null,
            'request' => [
                'method' => $request->method(),
                // The route pattern (posts/{post}) rather than the concrete URL.
                'path' => '/'.ltrim($request->route()?->uri() ?? 'unmatched', '/'),
                'queryParameterCount' => count($request->query()),
                'contentType' => self::contentType($request->headers->get('Content-Type')),
                'contentLength' => self::contentLength($request->headers->get('Content-Length')),
            ],
            'response' => [
                'statusCode' => $status,
                'contentType' => self::contentType($response->headers->get('Content-Type')),
                'contentLength' => self::contentLength($response->headers->get('Content-Length')),
            ],
            'durationMs' => round((hrtime(true) - $startedAt) / 1e6, 2),
        ]);

        return $response;
    }

    private static function contentType(?string $value): ?string
    {
        $type = strtolower(trim(explode(';', (string) $value)[0]));

        return preg_match('#^[a-z0-9.+-]+/[a-z0-9.+-]+$#', $type) === 1 ? $type : null;
    }

    private static function contentLength(?string $value): ?int
    {
        return is_string($value) && ctype_digit($value) ? (int) $value : null;
    }
}
