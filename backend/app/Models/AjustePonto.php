<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AjustePonto extends Model
{
    use HasFactory;

    protected $table = 'ajuste_pontos';

    protected $fillable = [
        'ponto_id',
        'solicitante_id',
        'gestor_id',
        'horario_anterior',
        'novo_horario',
        'motivo',
        'status',
        'data_solicitacao',
        'decidido_em',
        'observacao_decisao',
    ];

    protected $casts = [
        'horario_anterior' => 'datetime',
        'novo_horario' => 'datetime',
        'data_solicitacao' => 'datetime',
        'decidido_em' => 'datetime',
    ];

    public function ponto(): BelongsTo
    {
        return $this->belongsTo(Ponto::class);
    }

    public function solicitante(): BelongsTo
    {
        return $this->belongsTo(Funcionario::class, 'solicitante_id');
    }

    public function gestor(): BelongsTo
    {
        return $this->belongsTo(Gestor::class);
    }
}
