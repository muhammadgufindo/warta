<?php

return [

    // Commit SHA of the running image (set at build time), reported by GET /api/version.
    'revision' => env('APP_REVISION', 'local'),

    // Lifetime of an issued API token in seconds.
    'token_ttl' => (int) env('AUTH_TOKEN_TTL', 86400),

    // Lifetime of cached post pages and post details in seconds.
    'posts_cache_ttl' => (int) env('POSTS_CACHE_TTL', 300),

    'posts_per_page' => 10,

    // Compressed post images are written here and served by Caddy under media_url.
    'media_path' => env('MEDIA_PATH', storage_path('app/public/posts')),
    'media_url' => env('MEDIA_URL', '/media/posts'),

    // Cloudflare Turnstile on sign-in and sign-up; disabled when the secret is empty.
    'turnstile_secret' => env('TURNSTILE_SECRET_KEY'),

    'frontend_url' => env('FRONTEND_URL', 'http://localhost:8080'),

    // Seeded by Database\Seeders\AdminSeeder.
    'admin' => [
        'name' => env('ADMIN_NAME', 'Administrator'),
        'email' => env('ADMIN_EMAIL'),
        'password' => env('ADMIN_PASSWORD'),
    ],

    // Seeded by Database\Seeders\DemoSeeder when enabled.
    'demo' => [
        'enabled' => (bool) env('SEED_DEMO', false),
        'name' => env('DEMO_NAME', 'Demo Member'),
        'email' => env('DEMO_EMAIL'),
        'password' => env('DEMO_PASSWORD'),
    ],

    // Logs every SQL query to the default log channel. Used to verify the absence of N+1 queries.
    'log_queries' => (bool) env('LOG_QUERIES', false),

];
