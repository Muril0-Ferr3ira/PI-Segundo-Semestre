<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Empresa extends Model
{
    use HasFactory;

    protected $table = 'empresa';

    protected $primaryKey = 'id_empresa';

    public $timestamps = false;

    protected $fillable = [
        'nome',
        'cnpj',
        'local_trabalho',
        'latitude',
        'longitude',
        'raio_permitido',
    ];

    protected $appends = ['id'];

    protected $casts = [
        'latitude' => 'float',
        'longitude' => 'float',
        'raio_permitido' => 'integer',
    ];

    public function getIdAttribute(): ?int
    {
        return $this->attributes['id_empresa'] ?? null;
    }

    public function funcionarios(): HasMany
    {
        return $this->hasMany(Funcionario::class, 'id_empresa', 'id_empresa');
    }

    public function gestores(): HasMany
    {
        return $this->hasMany(Gestor::class, 'id_empresa', 'id_empresa');
    }
}
