<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cpmk', function (Blueprint $table) {
            $table->foreign('id_admin_pemeriksa')
                ->references('id_admin')
                ->on('admin_prodi')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('cpmk', function (Blueprint $table) {
            $table->dropForeign(['id_admin_pemeriksa']);
        });
    }
};