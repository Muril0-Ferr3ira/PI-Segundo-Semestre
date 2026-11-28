<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BiometriaFacial extends Model
{
    use HasFactory;

    protected $table = 'biometria_facial';

    protected $primaryKey = 'id_biometria';

    public const CREATED_AT = 'cadastrado_em';

    public const UPDATED_AT = 'atualizado_em';

    protected $fillable = [
        'id_funcionario',
        'foto_referencia_url',
        'face_descriptor',
        'modelo_ia',
        'ativo',
    ];

    protected $appends = ['id'];

    protected $casts = [
        'face_descriptor' => 'array',
        'ativo' => 'boolean',
    ];

    public function getIdAttribute(): ?int
    {
        return $this->attributes['id_biometria'] ?? null;
    }

    public function funcionario(): BelongsTo
    {
        return $this->belongsTo(Funcionario::class, 'id_funcionario', 'id_funcionario');
    }
}
