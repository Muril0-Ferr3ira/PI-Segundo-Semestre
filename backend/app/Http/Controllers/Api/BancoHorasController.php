<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BancoHoras;
use App\Models\Ponto;
use App\Services\BancoHorasService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BancoHorasController extends Controller
{
    public function __construct(
        protected BancoHorasService $bancoHorasService
    ) {}

    /**
     * Retorna o resumo do banco de horas e o espelho de ponto do mês.
     */
    public function index(Request $request): JsonResponse
    {
        $funcionario = $request->user()->funcionario;
        if (!$funcionario) {
            return response()->json(['detail' => 'Perfil de funcionário não localizado.'], 404);
        }

        $mes = $request->query('mes')
            ? Carbon::parse($request->query('mes'))->startOfMonth()
            : Carbon::now()->startOfMonth();

        // Garante sincronia dos dados
        $banco = $this->bancoHorasService->sincronizarBancoHoras($funcionario, $mes);

        // Busca registros do mês agrupados por dia para o espelho
        $pontos = Ponto::where('funcionario_id', $funcionario->id)
            ->whereBetween('data_hora', [$mes->copy()->startOfMonth(), $mes->copy()->endOfMonth()])
            ->orderBy('data_hora', 'asc')
            ->get()
            ->groupBy(fn ($p) => Carbon::parse($p->data_hora)->toDateString());

        $espelho = [];
        foreach ($pontos as $data => $registros) {
            $minutos = $this->bancoHorasService->calcularMinutosTrabalhados($registros);
            $espelho[] = [
                'data' => $data,
                'dia_semana' => Carbon::parse($data)->translatedFormat('l'),
                'minutos_trabalhados' => $minutos,
                'horas_formatadas' => sprintf('%02dh %02dmin', intdiv($minutos, 60), $minutos % 60),
                'registros' => $registros,
            ];
        }

        return response()->json([
            'mes_referencia' => $mes->format('Y-m'),
            'banco_horas' => [
                'minutos_trabalhados' => $banco->minutos_trabalhados,
                'minutos_extras' => $banco->minutos_extras,
                'minutos_devidos' => $banco->minutos_devidos,
                'saldo_minutos' => $banco->saldo_minutos,
                'saldo_formatado' => sprintf(
                    '%s%02dh %02dmin',
                    $banco->saldo_minutos < 0 ? '-' : '+',
                    abs(intdiv($banco->saldo_minutos, 60)),
                    abs($banco->saldo_minutos % 60)
                ),
                'fechado' => $banco->fechado,
            ],
            'espelho_ponto' => $espelho,
        ], 200);
    }
}
