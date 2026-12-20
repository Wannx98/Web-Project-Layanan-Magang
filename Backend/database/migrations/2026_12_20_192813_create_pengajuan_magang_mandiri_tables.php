
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Tabel pengajuan magang mandiri
        Schema::create('pengajuan_magang_mandiri', function (Blueprint $table) {
            $table->id('id_pengajuan_mandiri');

            $table->unsignedBigInteger('id_mahasiswa');

            // Informasi instansi yang ditemukan mahasiswa
            $table->string('nama_instansi');
            $table->text('alamat_instansi');
            $table->string('website_instansi')->nullable();
            $table->string('email_instansi')->nullable();

            // Informasi posisi magang
            $table->string('nama_posisi');
            $table->text('deskripsi_pekerjaan')->nullable();
            $table->date('periode_mulai');
            $table->date('periode_selesai');
            $table->string('link_rekrutmen')->nullable();

            $table->text('catatan_mahasiswa')->nullable();

            // Dosen ditentukan setelah verifikasi Admin
            $table->unsignedBigInteger('id_dosen')->nullable();

            $table->string('status')->default('MENUNGGU_VERIFIKASI_ADMIN');

            $table->timestamps();

            $table->foreign('id_mahasiswa')
                ->references('id_mahasiswa')
                ->on('mahasiswa')
                ->cascadeOnDelete();

            $table->foreign('id_dosen')
                ->references('id_dosen')
                ->on('dosen')
                ->nullOnDelete();

            $table->index('status');
        });

        // 2. Tabel dokumen pengajuan mandiri
        Schema::create('dokumen_pengajuan_mandiri', function (Blueprint $table) {
            $table->id('id_dokumen_mandiri');

            $table->unsignedBigInteger('id_pengajuan_mandiri');

            $table->string('nama_dokumen');
            $table->string('jenis_dokumen')->nullable();
            $table->string('url_file');

            $table->dateTime('tanggal_upload')->useCurrent();

            $table->string('status_verifikasi')->default('MENUNGGU');
            $table->text('catatan_verifikasi')->nullable();

            $table->foreign('id_pengajuan_mandiri')
                ->references('id_pengajuan_mandiri')
                ->on('pengajuan_magang_mandiri')
                ->cascadeOnDelete();
        });

        // 3. Tabel riwayat screening Admin dan Dosen
        Schema::create('screening_magang_mandiri', function (Blueprint $table) {
            $table->id('id_screening_mandiri');

            $table->unsignedBigInteger('id_pengajuan_mandiri');

            $table->unsignedBigInteger('id_admin')->nullable();
            $table->unsignedBigInteger('id_dosen')->nullable();

            // Tahap pemeriksaan: ADMIN atau DOSEN
            $table->string('tahap');

            // Hasil: DISETUJUI, DITOLAK, atau PERLU_REVISI
            $table->string('hasil');

            $table->text('catatan')->nullable();
            $table->dateTime('tanggal_screening')->useCurrent();

            $table->foreign('id_pengajuan_mandiri')
                ->references('id_pengajuan_mandiri')
                ->on('pengajuan_magang_mandiri')
                ->cascadeOnDelete();

            $table->foreign('id_admin')
                ->references('id_admin')
                ->on('admin_prodi')
                ->nullOnDelete();

            $table->foreign('id_dosen')
                ->references('id_dosen')
                ->on('dosen')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('screening_magang_mandiri');
        Schema::dropIfExists('dokumen_pengajuan_mandiri');
        Schema::dropIfExists('pengajuan_magang_mandiri');
    }
};
