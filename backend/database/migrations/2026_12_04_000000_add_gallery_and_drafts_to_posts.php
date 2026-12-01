<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Posts get up to six images (the first is the cover, mirrored in posts.image_path so the list
// needs no extra query) and a status: drafts are only visible to their author.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('post_images', function (Blueprint $table) {
            // The id is also the file name: <id>.webp and <id>-thumb.webp.
            $table->uuid('id')->primary();
            $table->foreignUuid('post_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('position');
            $table->timestamp('created_at')->nullable();
            $table->index(['post_id', 'position']);
        });

        Schema::table('posts', function (Blueprint $table) {
            $table->string('status', 16)->default('published')->after('excerpt');
            $table->index(['status', 'created_at']);
        });

        // Existing single images become the first image of their post.
        DB::table('posts')->whereNotNull('image_path')->select(['id', 'image_path', 'created_at'])->orderBy('id')
            ->chunk(200, function ($posts) {
                DB::table('post_images')->insert(array_map(fn ($post) => [
                    'id' => $post->image_path,
                    'post_id' => $post->id,
                    'position' => 0,
                    'created_at' => $post->created_at,
                ], $posts->all()));
            });
    }

    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->dropIndex(['status', 'created_at']);
            $table->dropColumn('status');
        });
        Schema::dropIfExists('post_images');
    }
};
