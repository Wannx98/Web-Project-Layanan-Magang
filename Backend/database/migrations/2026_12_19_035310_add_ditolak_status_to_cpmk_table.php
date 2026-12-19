<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            ALTER TABLE cpmk
            MODIFY status_data
            ENUM('DRAFT', 'TERVERIFIKASI', 'DITOLAK')
            NOT NULL DEFAULT 'DRAFT'
        ");
    }

    public function down(): void
    {
        DB::statement("
            ALTER TABLE cpmk
            MODIFY status_data
            ENUM('DRAFT', 'TERVERIFIKASI')
            NOT NULL DEFAULT 'DRAFT'
        ");
    }
};