<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ScreeningMagangMandiri extends Model
{
    protected $table = 'screening_magang_mandiri';

    protected $primaryKey = 'id_screening_mandiri';

    public $timestamps = false;

    protected $fillable = [
        'id_pengajuan_mandiri',
        'id_admin',
        'id_dosen',
        'tahap',
        'hasil',
        'catatan',
        'tanggal_screening',
    ];

    protected $casts = [
        'tanggal_screening' => 'datetime',
    ];

    public function pengajuan(): BelongsTo
    {
        return $this->belongsTo(
            PengajuanMagangMandiri::class,
            'id_pengajuan_mandiri',
            'id_pengajuan_mandiri'
        );
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(
            AdminProdi::class,
            'id_admin',
            'id_admin'
        );
    }

    public function dosen(): BelongsTo
    {
        return $this->belongsTo(
            Dosen::class,
            'id_dosen',
            'id_dosen'
        );
    }
}
