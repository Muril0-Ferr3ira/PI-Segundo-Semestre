<?php

namespace App\Services;

class GeolocationService
{
    private const RAIO_TERRA_METROS = 6371000;

    /**
     * Calcula a distância em metros entre duas coordenadas geográficas usando a fórmula de Haversine.
     */
    public function calcularDistancia(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) * sin($dLat / 2) +
            cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
            sin($dLon / 2) * sin($dLon / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return round(self::RAIO_TERRA_METROS * $c, 2);
    }

    /**
     * Valida se a coordenada está dentro do raio de tolerância permitido pela empresa.
     */
    public function estaNoRaio(float $userLat, float $userLon, float $empresaLat, float $empresaLon, int $raioMaximo): bool
    {
        $distancia = $this->calcularDistancia($userLat, $userLon, $empresaLat, $empresaLon);
        return $distancia <= $raioMaximo;
    }
}
