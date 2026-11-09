<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Justificativa;
use App\Models\Ponto;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JustificativaController extends Controller
{
    /**
     * Envia uma nova justificativa de ponto fora do raio ou ajuste.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ponto_id' => 'nullable|exists:pontos,id',
            'tipo' => 'required|string|max:50',
            'descricao' => 'required|string|min:10|max:1000',
            'anexo' => 'nullable|string|max:255',
        ]);

        $user = $request->user();
        $funcionario = $user->funcionario;

        if (!$funcionario) {
            return response()->json(['detail' => 'Perfil de funcionário não localizado.'], 404);
        }

        $justificativa = Justificativa::create([
            'funcionario_id' => $funcionario->id,
            'ponto_id' => $validated['ponto_id'] ?? null,
            'tipo' => $validated['tipo'],
            'descricao' => $validated['descricao'],
            'anexo' => $validated['anexo'] ?? null,
            'status' => 'pendente',
            'data_envio' => Carbon::now(),
        ]);

        return response()->json([
            'message' => 'Justificativa enviada com sucesso! Aguardando aprovação do gestor.',
            'justificativa' => $justificativa,
        ], 201);
    }

    /**
     * Lista as justificativas do funcionário logado.
     */
    public function index(Request $request): JsonResponse
    {
        $funcionario = $request->user()->funcionario;

        if (!$funcionario) {
            return response()->json(['detail' => 'Perfil de funcionário não localizado.'], 404);
        }

        $justificativas = Justificativa::with('ponto')
            ->where('funcionario_id', $funcionario->id)
            ->orderBy('data_envio', 'desc')
            ->paginate(15);

        return response()->json($justificativas, 200);
    }
}
