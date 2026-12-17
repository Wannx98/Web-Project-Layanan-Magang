<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Instansi extends Model
{
    protected $table = 'instansi';

    protected $primaryKey = 'id_instansi';

    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'nama_instansi',
        'alamat',
        'website',
        'kontak_email',
    ];
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'id');
    }

    public function programMagangs(): HasMany
    {
        return $this->hasMany(
            ProgramMagang::class,
            'id_instansi',
            'id_instansi'
        );
    }
}
