<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Dosen;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Mahasiswa extends Model
{
    protected $table = 'mahasiswa';

    protected $primaryKey = 'id_mahasiswa';

    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'nim',
        'nama',
        'email',
        'prodi',
        'angkatan',
    ];
    public function pengajuanMagangs(): HasMany
    {
        return $this->hasMany(
            PengajuanMagang::class,
            'id_mahasiswa',
            'id_mahasiswa'
        );
    }
    public function pengajuanMagangMandiris(): HasMany
    {
        return $this->hasMany(
            PengajuanMagangMandiri::class,
            'id_mahasiswa',
            'id_mahasiswa'
        );
    }
    public function rekomendasiAis(): HasMany
    {
    return $this->hasMany(
        RekomendasiAi::class,
        'id_mahasiswa',
        'id_mahasiswa'
         );
    }
    public function user()
    {
    return $this->belongsTo(User::class, 'user_id', 'id');
    }
    public function dosenPembimbing(): BelongsTo
    {
        return $this->belongsTo(
            Dosen::class,
            'id_dosen_pembimbing',
            'id_dosen'
        );
    }
}