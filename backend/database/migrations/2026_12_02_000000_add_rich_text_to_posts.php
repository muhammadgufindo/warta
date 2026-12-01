<?php

use App\Support\PostBody;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Post bodies become sanitized rich text (HTML). The list excerpt is stored as plain text, so
// the list query no longer cuts the body itself.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->string('excerpt', 220)->default('')->after('body');
        });

        // Earlier bodies were plain text: turn them into paragraphs and fill the excerpt.
        DB::table('posts')->select(['id', 'body'])->orderBy('id')->chunk(200, function ($posts) {
            foreach ($posts as $post) {
                $html = PostBody::sanitize($post->body);
                DB::table('posts')->where('id', $post->id)->update(['body' => $html, 'excerpt' => PostBody::excerpt($html)]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->dropColumn('excerpt');
        });
    }
};
