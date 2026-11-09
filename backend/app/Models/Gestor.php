<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Gestor extends Model
{
    use HasFactory;

    protected $table = 'gestores';

    protected $fillable = [
        'user_id',
        'empresa_id',
        'departamento',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function empresa(): BelongsTo
    {
        return $this->belongsTo(Empresa::class);
    }

    public function justificativasAvaliadas(): HasMany
    {
        return $this->hasMany(Justificativa::class, 'gestor_id');
    }

    public function ajustesAvaliados(): HasMany
    {
        return $this->hasMany(AjustePonto::class, 'gestor_id');
    }
}
