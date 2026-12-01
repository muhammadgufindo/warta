<?php

use App\Models\User;

return [

    'defaults' => [
        'guard' => 'api',
        'passwords' => 'users',
    ],

    // The api guard resolves users from opaque tokens stored in Redis.
    // See App\Providers\AppServiceProvider and App\Support\TokenSession.
    'guards' => [
        'api' => [
            'driver' => 'redis-token',
            'provider' => 'users',
        ],
    ],

    'providers' => [
        'users' => [
            'driver' => 'eloquent',
            'model' => User::class,
        ],
    ],

    'passwords' => [],

    'password_timeout' => 10800,

];
