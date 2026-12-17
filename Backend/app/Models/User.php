<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Relations\HasOne;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    // Relasi ke profil mahasiswa
    public function mahasiswa(): HasOne
    {
        return $this->hasOne(Mahasiswa::class, 'user_id', 'id');
    }

    // Relasi ke profil dosen
    public function dosen(): HasOne
    {
        return $this->hasOne(Dosen::class, 'user_id', 'id');
    }

    // Relasi ke profil admin
    public function adminProdi(): HasOne
    {
        return $this->hasOne(AdminProdi::class, 'user_id', 'id');
    }
    // Relasi ke Akun instansi
    public function instansi(): HasOne
    {
        return $this->hasOne(Instansi::class, 'user_id', 'id');
    }
}
