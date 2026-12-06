<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('avatar_path')->nullable();
            $table->string('city')->nullable();
            $table->json('preferred_styles')->nullable();
            $table->json('preferred_occasions')->nullable();
            $table->enum('temperature_unit', ['C', 'F'])->default('C');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['avatar_path', 'city', 'preferred_styles', 'preferred_occasions', 'temperature_unit']);
        });
    }
};
