<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Gestor extends Model
{
    use HasFactory;

    protected $table = 'gestor';

    protected $primaryKey = 'id_gestor';

    public $timestamps = false;

    protected $fillable = [
        'id_usuario',
        'id_empresa',
        'departamento',
    ];

    protected $appends = ['id'];

    public function getIdAttribute(): ?int
    {
        return $this->attributes['id_gestor'] ?? null;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_usuario', 'id_usuario');
    }

    public function empresa(): BelongsTo
    {
        return $this->belongsTo(Empresa::class, 'id_empresa', 'id_empresa');
    }

    public function justificativasAvaliadas(): HasMany
    {
        return $this->hasMany(Justificativa::class, 'id_gestor', 'id_gestor');
    }

    public function ajustesAvaliados(): HasMany
    {
        return $this->hasMany(AjustePonto::class, 'id_gestor', 'id_gestor');
    }
}
