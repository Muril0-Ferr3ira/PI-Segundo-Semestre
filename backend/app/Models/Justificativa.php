<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Justificativa extends Model
{
    use HasFactory;

    protected $table = 'justificativa';

    protected $primaryKey = 'id_justificativa';

    public $timestamps = false;

    protected $fillable = [
        'id_funcionario',
        'id_ponto',
        'id_gestor',
        'tipo',
        'descricao',
        'anexo',
        'status',
        'data_envio',
        'decidido_em',
        'observacao_gestor',
    ];

    protected $appends = ['id'];

    protected $casts = [
        'data_envio' => 'datetime',
        'decidido_em' => 'datetime',
    ];

    public function getIdAttribute(): ?int
    {
        return $this->attributes['id_justificativa'] ?? null;
    }

    public function funcionario(): BelongsTo
    {
        return $this->belongsTo(Funcionario::class, 'id_funcionario', 'id_funcionario');
    }

    public function ponto(): BelongsTo
    {
        return $this->belongsTo(Ponto::class, 'id_ponto', 'id_ponto');
    }

    public function gestor(): BelongsTo
    {
        return $this->belongsTo(Gestor::class, 'id_gestor', 'id_gestor');
    }
}
