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

    protected $table = 'funcionario';

    protected $primaryKey = 'id_funcionario';

    public $timestamps = false;

    protected $fillable = [
        'id_usuario',
        'id_empresa',
        'cargo',
        'carga_horaria_diaria',
        'data_admissao',
        'data_desligamento',
    ];

    protected $appends = ['id'];

    protected $casts = [
        'carga_horaria_diaria' => 'integer',
        'data_admissao' => 'date',
        'data_desligamento' => 'date',
    ];

    public function getIdAttribute(): ?int
    {
        return $this->attributes['id_funcionario'] ?? null;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_usuario', 'id_usuario');
    }

    public function empresa(): BelongsTo
    {
        return $this->belongsTo(Empresa::class, 'id_empresa', 'id_empresa');
    }

    public function pontos(): HasMany
    {
        return $this->hasMany(Ponto::class, 'id_funcionario', 'id_funcionario');
    }

    public function bancoHoras(): HasMany
    {
        return $this->hasMany(BancoHoras::class, 'id_funcionario', 'id_funcionario');
    }

    public function justificativas(): HasMany
    {
        return $this->hasMany(Justificativa::class, 'id_funcionario', 'id_funcionario');
    }

    public function ajustes(): HasMany
    {
        return $this->hasMany(AjustePonto::class, 'id_solicitante', 'id_funcionario');
    }

    public function biometria(): HasOne
    {
        return $this->hasOne(BiometriaFacial::class, 'id_funcionario', 'id_funcionario');
    }
}
