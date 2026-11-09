<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BiometriaFacial extends Model
{
    use HasFactory;

    protected $table = 'biometria_faciais';

    protected $fillable = [
        'funcionario_id',
        'foto_referencia_url',
        'face_descriptor',
        'modelo_ia',
        'ativo',
    ];

    protected $casts = [
        'face_descriptor' => 'array',
        'ativo' => 'boolean',
    ];

    public function funcionario(): BelongsTo
    {
        return $this->belongsTo(Funcionario::class);
    }
}
