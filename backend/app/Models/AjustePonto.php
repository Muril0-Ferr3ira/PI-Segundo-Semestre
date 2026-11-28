<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AjustePonto extends Model
{
    use HasFactory;

    protected $table = 'ajuste_ponto';

    protected $primaryKey = 'id_ajustes';

    public $timestamps = false;

    protected $fillable = [
        'id_ponto',
        'id_solicitante',
        'id_gestor',
        'horario_anterior',
        'novo_horario',
        'motivo',
        'status',
        'data_solicitacao',
        'decidido_em',
        'observacao_decisao',
    ];

    protected $appends = ['id'];

    protected $casts = [
        'horario_anterior' => 'datetime',
        'novo_horario' => 'datetime',
        'data_solicitacao' => 'datetime',
        'decidido_em' => 'datetime',
    ];

    public function getIdAttribute(): ?int
    {
        return $this->attributes['id_ajustes'] ?? null;
    }

    public function ponto(): BelongsTo
    {
        return $this->belongsTo(Ponto::class, 'id_ponto', 'id_ponto');
    }

    public function solicitante(): BelongsTo
    {
        return $this->belongsTo(Funcionario::class, 'id_solicitante', 'id_funcionario');
    }

    public function gestor(): BelongsTo
    {
        return $this->belongsTo(Gestor::class, 'id_gestor', 'id_gestor');
    }
}
