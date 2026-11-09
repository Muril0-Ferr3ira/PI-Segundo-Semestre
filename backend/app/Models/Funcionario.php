<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Funcionario extends Model
{
    use HasFactory;

    protected $table = 'funcionarios';

    protected $fillable = [
        'user_id',
        'empresa_id',
        'cargo',
        'carga_horaria_diaria',
        'data_admissao',
        'data_desligamento',
    ];

    protected $casts = [
        'carga_horaria_diaria' => 'integer',
        'data_admissao' => 'date',
        'data_desligamento' => 'date',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function empresa(): BelongsTo
    {
        return $this->belongsTo(Empresa::class);
    }

    public function pontos(): HasMany
    {
        return $this->hasMany(Ponto::class);
    }

    public function bancoHoras(): HasMany
    {
        return $this->hasMany(BancoHoras::class);
    }

    public function justificativas(): HasMany
    {
        return $this->hasMany(Justificativa::class);
    }

    public function ajustes(): HasMany
    {
        return $this->hasMany(AjustePonto::class, 'solicitante_id');
    }

    public function biometria(): HasOne
    {
        return $this->hasOne(BiometriaFacial::class);
    }
}
