<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DokumenPersyaratanProgram extends Model
{
    protected $table = 'dokumen_persyaratan_program';

    protected $primaryKey = 'id_dokumen_persyaratan';

    protected $fillable = [
        'id_program',
        'nama_dokumen',
        'deskripsi',
        'wajib',
    ];

    protected $casts = [
        'wajib' => 'boolean',
    ];

    public function program(): BelongsTo
    {
        return $this->belongsTo(
            ProgramMagang::class,
            'id_program',
            'id_program'
        );
    }
}
