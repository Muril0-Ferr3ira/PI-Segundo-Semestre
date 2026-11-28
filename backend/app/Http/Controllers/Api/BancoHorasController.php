<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ponto;
use App\Services\BancoHorasService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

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
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/not-found',
                'title' => 'Perfil não localizado',
                'status' => 404,
                'detail' => 'Perfil de funcionário não localizado.',
            ], 404);
        }

        $mes = $request->query('mes')
            ? Carbon::parse($request->query('mes'))->startOfMonth()
            : Carbon::now()->startOfMonth();

        $banco = $this->bancoHorasService->sincronizarBancoHoras($funcionario, $mes);

        $pontos = Ponto::where('id_funcionario', $funcionario->id_funcionario)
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
                'horas_formatadas' => $this->bancoHorasService->formatarMinutos($minutos),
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
                'saldo_formatado' => $this->bancoHorasService->formatarMinutos($banco->saldo_minutos, true),
                'fechado' => $banco->fechado,
            ],
            'espelho_ponto' => $espelho,
        ], 200);
    }

    /**
     * Exporta o espelho de ponto do mês selecionado em formato CSV (compatível com Excel PT-BR).
     */
    public function exportar(Request $request): Response
    {
        $funcionario = $request->user()->funcionario;
        if (!$funcionario) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/not-found',
                'title' => 'Perfil não localizado',
                'status' => 404,
                'detail' => 'Perfil de funcionário não localizado.',
            ], 404);
        }

        $mes = $request->query('mes')
            ? Carbon::parse($request->query('mes'))->startOfMonth()
            : Carbon::now()->startOfMonth();

        $banco = $this->bancoHorasService->sincronizarBancoHoras($funcionario, $mes);

        $pontos = Ponto::where('id_funcionario', $funcionario->id_funcionario)
            ->whereBetween('data_hora', [$mes->copy()->startOfMonth(), $mes->copy()->endOfMonth()])
            ->orderBy('data_hora', 'asc')
            ->get();

        $linhas = ["\xEF\xBB\xBFData;Dia;Tipo;Horario;Distancia_m;Status;NSR;Hash_Comprovante"];

        foreach ($pontos as $ponto) {
            $data = Carbon::parse($ponto->data_hora);
            $linhas[] = implode(';', [
                $data->format('d/m/Y'),
                $data->translatedFormat('l'),
                $ponto->tipo,
                $data->format('H:i:s'),
                $ponto->distancia_calculada !== null ? number_format((float) $ponto->distancia_calculada, 2, ',', '') : '',
                $ponto->status,
                $ponto->nsr ?? $ponto->id_ponto,
                $ponto->hash_comprovante ?? '',
            ]);
        }

        $linhas[] = '';
        $linhas[] = 'Resumo Banco de Horas;' . $mes->format('Y-m');
        $linhas[] = 'Total Trabalhado;' . $this->bancoHorasService->formatarMinutos($banco->minutos_trabalhados);
        $linhas[] = 'Horas Extras;' . $this->bancoHorasService->formatarMinutos($banco->minutos_extras);
        $linhas[] = 'Horas Devidas;' . $this->bancoHorasService->formatarMinutos($banco->minutos_devidos);
        $linhas[] = 'Saldo;' . $this->bancoHorasService->formatarMinutos($banco->saldo_minutos, true);

        $csv = implode("\r\n", $linhas) . "\r\n";
        $filename = 'espelho-ponto-' . $mes->format('Y-m') . '.csv';

        return response($csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }
}
