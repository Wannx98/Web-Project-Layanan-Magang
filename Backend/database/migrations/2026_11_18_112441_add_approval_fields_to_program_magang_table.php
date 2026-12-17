
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('program_magang', function (Blueprint $table) {
            $table->string('sumber_program', 20)
                ->default('INSTANSI');

            $table->string('status_pengajuan', 20)
                ->default('MENUNGGU');

            $table->unsignedBigInteger('id_admin_pemeriksa')
                ->nullable();

            $table->text('catatan_admin')
                ->nullable();

            $table->foreign('id_admin_pemeriksa')
                ->references('id_admin')
                ->on('admin_prodi')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('program_magang', function (Blueprint $table) {
            $table->dropForeign(['id_admin_pemeriksa']);

            $table->dropColumn([
                'sumber_program',
                'status_pengajuan',
                'id_admin_pemeriksa',
                'catatan_admin',
            ]);
        });
    }
};
