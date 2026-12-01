<?php

use App\Logging\JsonLineFormatter;
use Monolog\Handler\NullHandler;
use Monolog\Handler\StreamHandler;

// Every record goes to stdout (docker logs) and to a daily file, both as Gazpro-style JSON lines.
return [

    'default' => env('LOG_CHANNEL', 'stack'),

    'deprecations' => [
        'channel' => 'null',
        'trace' => false,
    ],

    'channels' => [

        'stack' => [
            'driver' => 'stack',
            'channels' => explode(',', (string) env('LOG_STACK', 'stdout,daily')),
            'ignore_exceptions' => false,
        ],

        // php-fpm forwards worker stderr to the container output (catch_workers_output).
        'stdout' => [
            'driver' => 'monolog',
            'level' => env('LOG_LEVEL', 'info'),
            'handler' => StreamHandler::class,
            'handler_with' => [
                'stream' => 'php://stderr',
            ],
            'formatter' => JsonLineFormatter::class,
        ],

        // One file per day (storage/logs/api-YYYY-MM-DD.log), kept for LOG_DAILY_DAYS days.
        'daily' => [
            'driver' => 'daily',
            'path' => storage_path('logs/api.log'),
            'level' => env('LOG_LEVEL', 'info'),
            'days' => (int) env('LOG_DAILY_DAYS', 14),
            'formatter' => JsonLineFormatter::class,
        ],

        'null' => [
            'driver' => 'monolog',
            'handler' => NullHandler::class,
        ],

        'emergency' => [
            'path' => storage_path('logs/api-emergency.log'),
        ],

    ],

];
