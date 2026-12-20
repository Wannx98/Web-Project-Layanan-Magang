
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dokumen_persyaratan_program', function (Blueprint $table) {
            $table->bigIncrements('id_dokumen_persyaratan');

            $table->unsignedBigInteger('id_program');

            $table->string('nama_dokumen', 100);
            $table->text('deskripsi')->nullable();

            $table->boolean('wajib')->default(true);

            $table->timestamps();

            $table->foreign('id_program')
                ->references('id_program')
                ->on('program_magang')
                ->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dokumen_persyaratan_program');
    }
};
