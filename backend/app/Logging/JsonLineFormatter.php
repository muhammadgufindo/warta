<?php

namespace App\Logging;

use Illuminate\Database\QueryException;
use Monolog\Formatter\FormatterInterface;
use Monolog\LogRecord;
use Throwable;

/**
 * One JSON object per line, in the same shape as the Gazpro stdout logger:
 * timestamp, level, service, environment, event, message, then the structured fields.
 * Sensitive keys are redacted and values are bounded, so logs never carry credentials.
 */
class JsonLineFormatter implements FormatterInterface
{
    private const SENSITIVE_KEY = '/(authorization|cookie|token|password|passwd|secret|credential|api.?key|private.?key|email.?address|phone|request.?body|response.?body)/i';

    private const RESERVED_KEYS = ['timestamp', 'level', 'service', 'environment', 'event', 'message'];

    private const MAX_DEPTH = 5;

    private const MAX_ITEMS = 50;

    private const MAX_STRING = 500;

    public function format(LogRecord $record): string
    {
        $context = $record->context;
        $event = is_string($context['event'] ?? null) ? $context['event'] : 'app.log';
        unset($context['event']);

        $line = [
            'timestamp' => $record->datetime->format('Y-m-d\TH:i:s.vP'),
            'level' => strtolower($record->level->getName()),
            'service' => 'warta-api',
            'environment' => (string) config('app.env', 'unknown'),
            'event' => $event,
            'message' => self::text($record->message),
        ];

        foreach (array_merge($record->extra, $context) as $key => $value) {
            if (! in_array($key, self::RESERVED_KEYS, true)) {
                $line[$key] = self::sanitize($value, (string) $key, 0);
            }
        }

        return json_encode($line, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PARTIAL_OUTPUT_ON_ERROR)."\n";
    }

    public function formatBatch(array $records): string
    {
        return implode('', array_map($this->format(...), $records));
    }

    /**
     * @return array{name: string, code?: string, message: string, location: string}
     */
    public static function error(Throwable $e): array
    {
        $code = (string) $e->getCode();

        return array_filter([
            'name' => class_basename($e),
            'code' => preg_match('/^[A-Za-z0-9_.-]{1,64}$/', $code) === 1 && $code !== '0' ? $code : null,
            'message' => self::errorMessage($e),
            'location' => basename($e->getFile()).':'.$e->getLine(),
        ]);
    }

    /**
     * Logs are viewable on the public /logs page, so error messages are scrubbed. Query errors
     * are replaced entirely because Laravel embeds the SQL bindings (emails, hashes) in them.
     */
    private static function errorMessage(Throwable $e): string
    {
        if ($e instanceof QueryException) {
            return 'Database query failed (SQLSTATE '.self::text((string) $e->getCode(), 10).')';
        }

        $message = self::text($e->getMessage(), 300);
        $message = (string) preg_replace('#([a-z][a-z0-9+.-]*://)[^@\s/]+@#i', '$1[REDACTED]@', $message);
        $message = (string) preg_replace('/\b(password|passwd|secret|token|authorization|cookie|credential|api.?key)\s*[:=]\s*("[^"]*"|\'[^\']*\'|[^\s,;]+)/i', '$1=[REDACTED]', $message);
        $message = (string) preg_replace('/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i', '[REDACTED_EMAIL]', $message);

        return (string) preg_replace('/\b[A-Za-z0-9+\/_=-]{32,}\b/', '[REDACTED]', $message);
    }

    private static function sanitize(mixed $value, string $key, int $depth): mixed
    {
        if ($key !== '' && preg_match(self::SENSITIVE_KEY, $key) === 1) {
            return '[REDACTED]';
        }

        return match (true) {
            $value === null, is_bool($value), is_int($value) => $value,
            is_float($value) => is_finite($value) ? $value : (string) $value,
            is_string($value) => self::text($value),
            $value instanceof Throwable => self::error($value),
            $depth >= self::MAX_DEPTH => '[MAX_DEPTH]',
            is_array($value) => self::sanitizeArray($value, $depth),
            $value instanceof \JsonSerializable => self::sanitize($value->jsonSerialize(), '', $depth + 1),
            $value instanceof \Stringable => self::text((string) $value),
            default => get_debug_type($value),
        };
    }

    private static function sanitizeArray(array $value, int $depth): array
    {
        $result = [];
        foreach (array_slice($value, 0, self::MAX_ITEMS, true) as $childKey => $childValue) {
            $result[$childKey] = self::sanitize($childValue, is_string($childKey) ? $childKey : '', $depth + 1);
        }

        return $result;
    }

    // Collapses control characters so every record stays on one physical line.
    private static function text(string $value, int $limit = self::MAX_STRING): string
    {
        return mb_substr(trim((string) preg_replace('/[\x00-\x1F\x7F]+/', ' ', $value)), 0, $limit);
    }
}
