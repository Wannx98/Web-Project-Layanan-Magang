<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cpmk', function (Blueprint $table) {
            $table->unsignedBigInteger('id_dosen_pengaju')
                ->nullable()
                ->after('id_mk');

            $table->foreign('id_dosen_pengaju')
                ->references('id_dosen')
                ->on('dosen')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('cpmk', function (Blueprint $table) {
            $table->dropForeign(['id_dosen_pengaju']);
            $table->dropColumn('id_dosen_pengaju');
        });
    }
};