
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('dokumen_pengajuan', function (Blueprint $table) {
            $table->unsignedBigInteger('id_dokumen_persyaratan')
                ->nullable()
                ->after('id_pengajuan');

            $table->foreign('id_dokumen_persyaratan')
                ->references('id_dokumen_persyaratan')
                ->on('dokumen_persyaratan_program')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('dokumen_pengajuan', function (Blueprint $table) {
            $table->dropForeign(['id_dokumen_persyaratan']);
            $table->dropColumn('id_dokumen_persyaratan');
        });
    }
};
