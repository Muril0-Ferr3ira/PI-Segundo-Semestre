<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AjustePonto;
use App\Models\Ponto;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AjustePontoController extends Controller
{
    /**
     * Solicita um ajuste manual em um registro de ponto.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ponto_id' => 'required|exists:ponto,id_ponto',
            'novo_horario' => 'required|string|max:50',
            'motivo' => 'required|string|min:5|max:255',
        ]);

        $funcionario = $request->user()->funcionario;
        if (!$funcionario) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/not-found',
                'title' => 'Perfil não localizado',
                'status' => 404,
                'detail' => 'Perfil de funcionário não localizado.',
            ], 404);
        }

        $ponto = Ponto::where('id_ponto', $validated['ponto_id'])
            ->where('id_funcionario', $funcionario->id_funcionario)
            ->first();

        if (!$ponto) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/not-found',
                'title' => 'Registro não encontrado',
                'status' => 404,
                'detail' => 'Registro de ponto não encontrado para este colaborador.',
            ], 404);
        }

        $jaPendente = AjustePonto::where('id_ponto', $ponto->id_ponto)
            ->where('status', 'pendente')
            ->exists();

        if ($jaPendente) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/conflict',
                'title' => 'Solicitação já pendente',
                'status' => 409,
                'detail' => 'Já existe uma solicitação de ajuste pendente para este registro de ponto.',
            ], 409);
        }

        $novoHorario = $this->parseNovoHorario($validated['novo_horario'], Carbon::parse($ponto->data_hora));
        if (!$novoHorario) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/unprocessable',
                'title' => 'Horário inválido',
                'status' => 422,
                'detail' => 'Informe um horário válido (HH:mm ou data completa).',
            ], 422);
        }

        $ajuste = AjustePonto::create([
            'id_ponto' => $ponto->id_ponto,
            'id_solicitante' => $funcionario->id_funcionario,
            'horario_anterior' => $ponto->data_hora,
            'novo_horario' => $novoHorario,
            'motivo' => $validated['motivo'],
            'status' => 'pendente',
            'data_solicitacao' => Carbon::now(),
        ]);

        return response()->json([
            'message' => 'Solicitação de ajuste enviada para análise do gestor.',
            'ajuste' => $ajuste,
        ], 201);
    }

    /**
     * Lista as solicitações de ajuste do funcionário.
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

        $ajustes = AjustePonto::with('ponto')
            ->where('id_solicitante', $funcionario->id_funcionario)
            ->orderBy('data_solicitacao', 'desc')
            ->paginate(15);

        return response()->json($ajustes, 200);
    }

    private function parseNovoHorario(string $valor, Carbon $dataBase): ?Carbon
    {
        $valor = trim($valor);

        try {
            if (preg_match('/^\d{2}:\d{2}(:\d{2})?$/', $valor)) {
                $hora = strlen($valor) === 5 ? "{$valor}:00" : $valor;
                return Carbon::parse($dataBase->toDateString() . ' ' . $hora);
            }

            return Carbon::parse($valor);
        } catch (Throwable) {
            return null;
        }
    }
}
