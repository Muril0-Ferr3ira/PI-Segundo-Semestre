<?php

namespace App\Services;

use App\Models\Ponto;
use Carbon\Carbon;

class JornadaService
{
    /**
     * Calcula os minutos trabalhados a partir dos registros ordenados de pontos de um dia.
     *
     * @param iterable<Ponto> $pontosDoDia
     */
    public function calcularMinutosTrabalhados(iterable $pontosDoDia): int
    {
        $pontos = collect($pontosDoDia)->sortBy('data_hora')->values();
        $totalMinutos = 0;

        $entrada = null;
        $fimIntervalo = null;

        foreach ($pontos as $p) {
            if (!in_array($p->status, ['valido', 'ajustado'], true)) {
                continue;
            }

            switch ($p->tipo) {
                case 'entrada':
                    $entrada = Carbon::parse($p->data_hora);
                    break;
                case 'inicio_intervalo':
                    if ($entrada) {
                        $totalMinutos += $entrada->diffInMinutes(Carbon::parse($p->data_hora));
                        $entrada = null;
                    }
                    break;
                case 'fim_intervalo':
                    $fimIntervalo = Carbon::parse($p->data_hora);
                    break;
                case 'saida':
                    if ($fimIntervalo) {
                        $totalMinutos += $fimIntervalo->diffInMinutes(Carbon::parse($p->data_hora));
                        $fimIntervalo = null;
                    } elseif ($entrada) {
                        $totalMinutos += $entrada->diffInMinutes(Carbon::parse($p->data_hora));
                        $entrada = null;
                    }
                    break;
            }
        }

        return $totalMinutos;
    }

    /**
     * Formata uma quantidade de minutos em HHh MMmin.
     */
    public function formatarMinutos(int $minutos): string
    {
        $absMinutos = abs($minutos);

        return sprintf('%02dh %02dmin', intdiv($absMinutos, 60), $absMinutos % 60);
    }
}
