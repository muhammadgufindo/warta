<?php

return [

    // Token-only API: the Next.js server sends the bearer token on every call, so there is no
    // cookie (stateful) login and no fallback guard.
    'stateful' => [],

    'guard' => [],

    // Each token gets its own expires_at (AUTH_TOKEN_TTL) when it is issued.
    'expiration' => null,

    // A recognisable prefix lets secret scanners spot a leaked token.
    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', 'warta_'),

    // No database write on every request just to record the last use.
    'last_used_at' => false,

];
