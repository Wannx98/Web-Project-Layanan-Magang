<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DokumenPengajuanMandiri extends Model
{
    protected $table = 'dokumen_pengajuan_mandiri';

    protected $primaryKey = 'id_dokumen_mandiri';

    public $timestamps = false;

    protected $fillable = [
        'id_pengajuan_mandiri',
        'nama_dokumen',
        'jenis_dokumen',
        'url_file',
        'tanggal_upload',
        'status_verifikasi',
        'catatan_verifikasi',
    ];

    protected $casts = [
        'tanggal_upload' => 'datetime',
    ];

    public function pengajuan(): BelongsTo
    {
        return $this->belongsTo(
            PengajuanMagangMandiri::class,
            'id_pengajuan_mandiri',
            'id_pengajuan_mandiri'
        );
    }
}
