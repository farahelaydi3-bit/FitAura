<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('clothing_items', function (Blueprint $table) {
            $table->string('original_image_path')->nullable()->after('image_path');
            $table->unsignedInteger('wear_count')->default(0)->after('is_favorite');
        });
    }

    public function down(): void
    {
        Schema::table('clothing_items', function (Blueprint $table) {
            $table->dropColumn(['original_image_path', 'wear_count']);
        });
    }
};
