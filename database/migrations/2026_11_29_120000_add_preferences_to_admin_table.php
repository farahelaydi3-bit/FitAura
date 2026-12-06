<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admin', function (Blueprint $table) {
            $table->json('preferred_styles')->nullable();
            $table->json('preferred_occasions')->nullable();
            $table->string('appearance_theme', 20)->default('system');
            $table->string('city')->nullable();
            $table->char('temperature_unit', 1)->default('C');
            $table->json('notification_preferences')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('admin', function (Blueprint $table) {
            $table->dropColumn([
                'preferred_styles',
                'preferred_occasions',
                'appearance_theme',
                'city',
                'temperature_unit',
                'notification_preferences',
            ]);
        });
    }
};
