<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Justificativa extends Model
{
    use HasFactory;

    protected $table = 'justificativas';

    protected $fillable = [
        'funcionario_id',
        'ponto_id',
        'gestor_id',
        'tipo',
        'descricao',
        'anexo',
        'status',
        'data_envio',
        'decidido_em',
        'observacao_gestor',
    ];

    protected $casts = [
        'data_envio' => 'datetime',
        'decidido_em' => 'datetime',
    ];

    public function funcionario(): BelongsTo
    {
        return $this->belongsTo(Funcionario::class);
    }

    public function ponto(): BelongsTo
    {
        return $this->belongsTo(Ponto::class);
    }

    public function gestor(): BelongsTo
    {
        return $this->belongsTo(Gestor::class);
    }
}
