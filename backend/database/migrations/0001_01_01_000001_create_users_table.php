<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('role_id')->constrained()->restrictOnDelete();
            $table->string('name', 100);
            $table->string('email')->unique();
            $table->string('password');
            // A new account needs a verified email and an admin approval before it can sign in.
            $table->timestamp('email_verified_at')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->uuid('approved_by')->nullable();
            $table->timestamps();

            $table->index(['approved_at', 'email_verified_at']);
            $table->index('created_at');
        });

        // A self-reference needs the primary key to exist first, which PostgreSQL enforces.
        Schema::table('users', function (Blueprint $table) {
            $table->foreign('approved_by')->references('id')->on('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
