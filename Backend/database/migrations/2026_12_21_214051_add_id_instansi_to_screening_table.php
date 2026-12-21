<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('screening', function (Blueprint $table) {
            $table->foreignId('id_instansi')
                ->nullable()
                ->after('id_admin')
                ->constrained('instansi', 'id_instansi')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('screening', function (Blueprint $table) {
            $table->dropForeign(['id_instansi']);
            $table->dropColumn('id_instansi');
        });
    }
};