<?php

namespace App\Services;

use App\Models\Ponto;

class ComprovanteService
{
    /**
     * Gera o próximo Número Sequencial de Registro (NSR) em ordem crescente.
     */
    public function gerarProximoNsr(): int
    {
        return (int) (Ponto::max('nsr') ?? 0) + 1;
    }

    /**
     * Gera o hash HMAC-SHA256 criptográfico do comprovante conforme Portaria MTE 671/2021.
     */
    public function gerarHashComprovante(
        int $nsr,
        int $funcionarioId,
        string $tipo,
        string $dataHoraIso,
        float $latitude,
        float $longitude
    ): string {
        $payload = implode('|', [
            $nsr,
            $funcionarioId,
            $tipo,
            $dataHoraIso,
            number_format($latitude, 8, '.', ''),
            number_format($longitude, 8, '.', ''),
        ]);

        return hash_hmac('sha256', $payload, (string) config('app.key', 'pontoazul-key'));
    }
}
