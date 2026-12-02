<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PasswordController;
use App\Http\Controllers\Api\PostController;
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\StatsController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

// Public: lets CI confirm which commit production runs.
Route::get('version', fn () => response()->json(['revision' => config('warta.revision')]));

Route::middleware('throttle:auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('email/verify', [AuthController::class, 'verifyEmail']);
});

Route::post('email/resend', [AuthController::class, 'resendVerification'])->middleware('throttle:resend');
Route::post('password/forgot', [PasswordController::class, 'forgot'])->middleware('throttle:resend');
Route::post('password/reset', [PasswordController::class, 'reset'])->middleware('throttle:auth');

Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    Route::post('logout', [AuthController::class, 'logout']);
    Route::get('me', [AuthController::class, 'me']);
    Route::get('stats', StatsController::class);
    Route::get('users', [UserController::class, 'directory']);

    Route::get('posts', [PostController::class, 'index']);
    Route::get('posts/{post}', [PostController::class, 'show'])->whereUuid('post');

    Route::middleware('throttle:writes')->group(function () {
        Route::post('posts', [PostController::class, 'store']);
        Route::match(['put', 'patch'], 'posts/{post}', [PostController::class, 'update'])->whereUuid('post');
        Route::delete('posts/{post}', [PostController::class, 'destroy'])->whereUuid('post');

        Route::delete('admin/users/{user}', [UserController::class, 'destroy'])->whereUuid('user');
        Route::put('admin/users/{user}/role', [UserController::class, 'updateRole'])->whereUuid('user');
        Route::post('admin/roles', [RoleController::class, 'store']);
        Route::put('admin/roles/{role}', [RoleController::class, 'update'])->whereUuid('role');
        Route::delete('admin/roles/{role}', [RoleController::class, 'destroy'])->whereUuid('role');
    });

    Route::get('admin/users', [UserController::class, 'index']);
    Route::get('admin/roles', [RoleController::class, 'index']);
});
