<?php

use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        // personal_access_tokens is created by 2026_11_28_120345.
        // Retain this migration name for installations that already recorded it.
    }

    public function down(): void
    {
        // The original migration owns the table and its rollback.
    }
};
