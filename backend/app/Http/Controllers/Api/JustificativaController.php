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
     * Envia uma nova justificativa de ponto fora do raio ou ocorrência.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ponto_id' => 'nullable|exists:ponto,id_ponto',
            'tipo' => 'required|string|max:50',
            'descricao' => 'required|string|min:10|max:1000',
            'anexo' => 'nullable|string|max:255',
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

        $pontoId = $validated['ponto_id'] ?? null;
        if ($pontoId !== null) {
            $ponto = Ponto::where('id_ponto', $pontoId)
                ->where('id_funcionario', $funcionario->id_funcionario)
                ->first();

            if (!$ponto) {
                return response()->json([
                    'type' => 'https://api.pontoazul.local/errors/forbidden',
                    'title' => 'Acesso negado',
                    'status' => 403,
                    'detail' => 'O registro de ponto informado não pertence ao usuário autenticado.',
                ], 403);
            }

            if (Justificativa::where('id_ponto', $pontoId)->exists()) {
                return response()->json([
                    'type' => 'https://api.pontoazul.local/errors/conflict',
                    'title' => 'Justificativa duplicada',
                    'status' => 409,
                    'detail' => 'Já existe uma justificativa vinculada a este registro de ponto.',
                ], 409);
            }
        }

        $justificativa = Justificativa::create([
            'id_funcionario' => $funcionario->id_funcionario,
            'id_ponto' => $pontoId,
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
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/not-found',
                'title' => 'Perfil não localizado',
                'status' => 404,
                'detail' => 'Perfil de funcionário não localizado.',
            ], 404);
        }

        $justificativas = Justificativa::with('ponto')
            ->where('id_funcionario', $funcionario->id_funcionario)
            ->orderBy('data_envio', 'desc')
            ->paginate(15);

        return response()->json($justificativas, 200);
    }
}
