<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Cpmk extends Model
{
    protected $table = 'cpmk';

    protected $primaryKey = 'id_cpmk';

    public $timestamps = false;

    protected $fillable = [
        'id_mk',
        'id_dosen_pengaju',
        'id_admin_pemeriksa',
        'kode_cpmk',
        'deskripsi',
        'status_data',
        'catatan_admin',
    ];

    /**
     * Mata kuliah yang memiliki CPMK.
     */
    public function mataKuliah(): BelongsTo
    {
        return $this->belongsTo(
            MataKuliah::class,
            'id_mk',
            'id_mk'
        );
    }

    /**
     * Dosen yang mengajukan CPMK.
     */
    public function dosenPengaju(): BelongsTo
    {
        return $this->belongsTo(
            Dosen::class,
            'id_dosen_pengaju',
            'id_dosen'
        );
    }

    /**
     * Admin yang memeriksa CPMK.
     */
    public function adminPemeriksa(): BelongsTo
    {
        return $this->belongsTo(
            AdminProdi::class,
            'id_admin_pemeriksa',
            'id_admin'
        );
    }

    /**
     * Detail rekomendasi AI yang menggunakan CPMK.
     */
    public function rekomendasiAiDetails(): HasMany
    {
        return $this->hasMany(
            RekomendasiAiDetail::class,
            'id_cpmk',
            'id_cpmk'
        );
    }
}