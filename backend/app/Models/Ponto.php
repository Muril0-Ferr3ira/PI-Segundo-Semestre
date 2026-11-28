<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Ponto extends Model
{
    use HasFactory;

    protected $table = 'ponto';

    protected $primaryKey = 'id_ponto';

    public $timestamps = false;

    protected $fillable = [
        'nsr',
        'id_funcionario',
        'tipo',
        'data_hora',
        'registrado_em',
        'latitude',
        'longitude',
        'distancia_calculada',
        'foto_batida_url',
        'score_biometria',
        'biometria_validada',
        'status',
        'hash_comprovante',
    ];

    protected $appends = ['id'];

    protected $casts = [
        'nsr' => 'integer',
        'data_hora' => 'datetime',
        'registrado_em' => 'datetime',
        'latitude' => 'float',
        'longitude' => 'float',
        'distancia_calculada' => 'float',
        'score_biometria' => 'float',
        'biometria_validada' => 'boolean',
    ];

    public function getIdAttribute(): ?int
    {
        return $this->attributes['id_ponto'] ?? null;
    }

    public function funcionario(): BelongsTo
    {
        return $this->belongsTo(Funcionario::class, 'id_funcionario', 'id_funcionario');
    }

    public function justificativa(): HasOne
    {
        return $this->hasOne(Justificativa::class, 'id_ponto', 'id_ponto');
    }

    public function ajustes(): HasMany
    {
        return $this->hasMany(AjustePonto::class, 'id_ponto', 'id_ponto');
    }
}
