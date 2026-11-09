<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Empresa extends Model
{
    use HasFactory;

    protected $table = 'empresas';

    protected $fillable = [
        'nome',
        'cnpj',
        'local_trabalho',
        'latitude',
        'longitude',
        'raio_permitido',
    ];

    protected $casts = [
        'latitude' => 'float',
        'longitude' => 'float',
        'raio_permitido' => 'integer',
    ];

    public function funcionarios(): HasMany
    {
        return $this->hasMany(Funcionario::class);
    }

    public function gestores(): HasMany
    {
        return $this->hasMany(Gestor::class);
    }
}
