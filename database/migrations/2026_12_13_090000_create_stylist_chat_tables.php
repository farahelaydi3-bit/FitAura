<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stylist_conversations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title', 180);
            $table->timestamps();
            $table->index(['user_id', 'updated_at']);
        });

        Schema::create('stylist_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stylist_conversation_id')->constrained('stylist_conversations')->cascadeOnDelete();
            $table->string('role', 20);
            $table->text('content');
            $table->json('recommendations')->nullable();
            $table->smallInteger('feedback')->nullable();
            $table->timestamps();
            $table->index(['stylist_conversation_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stylist_messages');
        Schema::dropIfExists('stylist_conversations');
    }
};
