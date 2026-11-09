<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AjustePonto;
use App\Models\Ponto;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AjustePontoController extends Controller
{
    /**
     * Solicita um ajuste manual em um registro de ponto.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ponto_id' => 'required|exists:pontos,id',
            'novo_horario' => 'required|date',
            'motivo' => 'required|string|min:5|max:255',
        ]);

        $funcionario = $request->user()->funcionario;
        if (!$funcionario) {
            return response()->json(['detail' => 'Perfil de funcionário não localizado.'], 404);
        }

        $ponto = Ponto::where('id', $validated['ponto_id'])
            ->where('funcionario_id', $funcionario->id)
            ->firstOrFail();

        $ajuste = AjustePonto::create([
            'ponto_id' => $ponto->id,
            'solicitante_id' => $funcionario->id,
            'horario_anterior' => $ponto->data_hora,
            'novo_horario' => Carbon::parse($validated['novo_horario']),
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
            return response()->json(['detail' => 'Perfil de funcionário não localizado.'], 404);
        }

        $ajustes = AjustePonto::with('ponto')
            ->where('solicitante_id', $funcionario->id)
            ->orderBy('data_solicitacao', 'desc')
            ->paginate(15);

        return response()->json($ajustes, 200);
    }
}
