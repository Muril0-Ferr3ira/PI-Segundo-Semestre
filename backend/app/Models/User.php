<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $table = 'usuario';

    protected $primaryKey = 'id_usuario';

    public $timestamps = false;

    protected $fillable = [
        'nome',
        'email',
        'senha',
        'role',
        'ativo',
        'data_cadastro',
    ];

    protected $hidden = [
        'senha',
    ];

    protected $appends = [
        'id',
        'name',
    ];

    protected function casts(): array
    {
        return [
            'senha' => 'hashed',
            'ativo' => 'boolean',
            'data_cadastro' => 'datetime',
        ];
    }

    public function getAuthPasswordName(): string
    {
        return 'senha';
    }

    public function getIdAttribute(): ?int
    {
        return $this->attributes['id_usuario'] ?? null;
    }

    public function getNameAttribute(): ?string
    {
        return $this->attributes['nome'] ?? null;
    }

    public function funcionario(): HasOne
    {
        return $this->hasOne(Funcionario::class, 'id_usuario', 'id_usuario');
    }

    public function gestor(): HasOne
    {
        return $this->hasOne(Gestor::class, 'id_usuario', 'id_usuario');
    }

    public function isGestor(): bool
    {
        return $this->role === 'gestor' || $this->role === 'admin';
    }

    public function isFuncionario(): bool
    {
        return $this->role === 'funcionario';
    }
}
