<?php

use App\Models\User;

return [

    'defaults' => [
        'guard' => 'sanctum',
        'passwords' => 'users',
    ],

    // Bearer tokens from Laravel Sanctum (personal_access_tokens); see config/sanctum.php.
    'guards' => [
        'sanctum' => [
            'driver' => 'sanctum',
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
