<?php

namespace App\Services;

use App\Models\BancoHoras;
use App\Models\Funcionario;
use App\Models\Ponto;
use Carbon\Carbon;

class BancoHorasService
{
    /**
     * Calcula os minutos trabalhados a partir dos registros ordenados de pontos de um dia.
     *
     * @param iterable<Ponto> $pontosDoDia
     * @return int
     */
    public function calcularMinutosTrabalhados(iterable $pontosDoDia): int
    {
        $pontos = collect($pontosDoDia)->sortBy('data_hora')->values();
        $totalMinutos = 0;

        $entrada = null;
        $fimIntervalo = null;

        foreach ($pontos as $p) {
            if (!in_array($p->status, ['valido', 'ajustado'], true)) {
                continue; // Apenas batidas válidas ou ajustadas entram no cálculo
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
     * Atualiza ou inicializa o saldo de banco de horas do funcionário para o mês corrente.
     */
    public function sincronizarBancoHoras(Funcionario $funcionario, Carbon $data): BancoHoras
    {
        $mesRef = $data->copy()->startOfMonth()->toDateString();

        $banco = BancoHoras::where('id_funcionario', $funcionario->id_funcionario)
            ->whereDate('mes_referencia', $mesRef)
            ->first();

        if (!$banco) {
            $banco = BancoHoras::create([
                'id_funcionario' => $funcionario->id_funcionario,
                'mes_referencia' => $mesRef,
                'minutos_trabalhados' => 0,
                'minutos_extras' => 0,
                'minutos_devidos' => 0,
                'saldo_minutos' => 0,
                'fechado' => false,
            ]);
        }

        // Agrupa todos os pontos do mês por dia e calcula o saldo
        $pontosDoMes = Ponto::where('id_funcionario', $funcionario->id_funcionario)
            ->whereBetween('data_hora', [$data->copy()->startOfMonth(), $data->copy()->endOfMonth()])
            ->whereIn('status', ['valido', 'ajustado'])
            ->get()
            ->groupBy(fn ($p) => Carbon::parse($p->data_hora)->toDateString());

        $totalMinutosTrabalhados = 0;
        $diasTrabalhados = $pontosDoMes->count();
        $cargaEsperada = $diasTrabalhados * $funcionario->carga_horaria_diaria;

        foreach ($pontosDoMes as $dia => $pontos) {
            $totalMinutosTrabalhados += $this->calcularMinutosTrabalhados($pontos);
        }

        $saldo = $totalMinutosTrabalhados - $cargaEsperada;
        $extras = max(0, $saldo);
        $devidos = max(0, -$saldo);

        $banco->update([
            'minutos_trabalhados' => $totalMinutosTrabalhados,
            'minutos_extras' => $extras,
            'minutos_devidos' => $devidos,
            'saldo_minutos' => $saldo,
        ]);

        return $banco;
    }

    /**
     * Formata uma quantidade de minutos em HHh MMmin (opcionalmente com sinal).
     */
    public function formatarMinutos(int $minutos, bool $comSinal = false): string
    {
        $prefixo = '';
        if ($comSinal) {
            $prefixo = $minutos < 0 ? '-' : '+';
        }

        $absMinutos = abs($minutos);

        return sprintf('%s%02dh %02dmin', $prefixo, intdiv($absMinutos, 60), $absMinutos % 60);
    }
}
