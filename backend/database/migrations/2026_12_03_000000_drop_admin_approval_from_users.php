<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// The technical test does not ask for admin approval: a verified email is enough to sign in.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['approved_by']);
            $table->dropIndex(['approved_at', 'email_verified_at']);
            $table->dropColumn(['approved_at', 'approved_by']);
            $table->index('email_verified_at');
        });

        // The permission is gone; role_permission rows go with it through the foreign key.
        DB::table('permissions')->where('code', 'users.approve')->delete();
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['email_verified_at']);
            $table->timestamp('approved_at')->nullable();
            $table->foreignUuid('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->index(['approved_at', 'email_verified_at']);
        });
    }
};
