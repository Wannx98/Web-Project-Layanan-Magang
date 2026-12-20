<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PengajuanMagangMandiri extends Model
{
    protected $table = 'pengajuan_magang_mandiri';

    protected $primaryKey = 'id_pengajuan_mandiri';

    protected $fillable = [
        'id_mahasiswa',
        'nama_instansi',
        'alamat_instansi',
        'website_instansi',
        'email_instansi',
        'nama_posisi',
        'deskripsi_pekerjaan',
        'periode_mulai',
        'periode_selesai',
        'link_rekrutmen',
        'catatan_mahasiswa',
        'id_dosen',
        'status',
    ];

    protected $casts = [
        'periode_mulai' => 'date',
        'periode_selesai' => 'date',
    ];

    public function mahasiswa(): BelongsTo
    {
        return $this->belongsTo(Mahasiswa::class, 'id_mahasiswa', 'id_mahasiswa');
    }

    public function dosen(): BelongsTo
    {
        return $this->belongsTo(Dosen::class, 'id_dosen', 'id_dosen');
    }

    public function dokumen(): HasMany
    {
        return $this->hasMany(
            DokumenPengajuanMandiri::class,
            'id_pengajuan_mandiri',
            'id_pengajuan_mandiri'
        );
    }

    public function screening(): HasMany
    {
        return $this->hasMany(
            ScreeningMagangMandiri::class,
            'id_pengajuan_mandiri',
            'id_pengajuan_mandiri'
        );
    }
}
