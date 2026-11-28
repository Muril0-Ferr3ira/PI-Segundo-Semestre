<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BancoHoras extends Model
{
    use HasFactory;

    protected $table = 'banco_horas';

    protected $primaryKey = 'id_banco_horas';

    public $timestamps = false;

    protected $fillable = [
        'id_funcionario',
        'mes_referencia',
        'minutos_trabalhados',
        'minutos_extras',
        'minutos_devidos',
        'saldo_minutos',
        'fechado',
    ];

    protected $appends = ['id'];

    protected $casts = [
        'mes_referencia' => 'date',
        'minutos_trabalhados' => 'integer',
        'minutos_extras' => 'integer',
        'minutos_devidos' => 'integer',
        'saldo_minutos' => 'integer',
        'fechado' => 'boolean',
    ];

    public function getIdAttribute(): ?int
    {
        return $this->attributes['id_banco_horas'] ?? null;
    }

    public function funcionario(): BelongsTo
    {
        return $this->belongsTo(Funcionario::class, 'id_funcionario', 'id_funcionario');
    }
}
