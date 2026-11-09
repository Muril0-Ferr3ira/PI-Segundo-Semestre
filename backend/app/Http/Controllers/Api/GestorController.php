<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AjustePonto;
use App\Models\Funcionario;
use App\Models\Justificativa;
use App\Models\Ponto;
use App\Services\BancoHorasService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GestorController extends Controller
{
    public function __construct(
        protected BancoHorasService $bancoHorasService
    ) {}

    /**
     * Dashboard gerencial: métricas de hoje, equipe e pendências.
     */
    public function dashboard(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user->isGestor()) {
            return response()->json(['detail' => 'Acesso restrito a gestores e RH.'], 403);
        }

        $gestor = $user->gestor;
        $empresaId = $gestor?->empresa_id;

        $totalFuncionarios = Funcionario::where('empresa_id', $empresaId)->count();

        $pontosHoje = Ponto::whereHas('funcionario', fn ($q) => $q->where('empresa_id', $empresaId))
            ->whereDate('data_hora', Carbon::today())
            ->get();

        $funcionariosComPontoHoje = $pontosHoje->pluck('funcionario_id')->unique()->count();

        $justificativasPendentes = Justificativa::whereHas('funcionario', fn ($q) => $q->where('empresa_id', $empresaId))
            ->where('status', 'pendente')
            ->count();

        $ajustesPendentes = AjustePonto::whereHas('solicitante', fn ($q) => $q->where('empresa_id', $empresaId))
            ->where('status', 'pendente')
            ->count();

        return response()->json([
            'resumo' => [
                'total_equipe' => $totalFuncionarios,
                'pontos_hoje' => $funcionariosComPontoHoje,
                'ausentes_hoje' => max(0, $totalFuncionarios - $funcionariosComPontoHoje),
                'justificativas_pendentes' => $justificativasPendentes,
                'ajustes_pendentes' => $ajustesPendentes,
            ],
            'departamento' => $gestor?->departamento ?? 'Geral',
        ], 200);
    }

    /**
     * Lista justificativas pendentes ou filtradas para aprovação.
     */
    public function justificativas(Request $request): JsonResponse
    {
        $gestor = $request->user()->gestor;
        $status = $request->query('status', 'pendente');

        $query = Justificativa::with(['funcionario.user', 'ponto'])
            ->whereHas('funcionario', fn ($q) => $q->where('empresa_id', $gestor?->empresa_id));

        if ($status !== 'todas') {
            $query->where('status', $status);
        }

        $justificativas = $query->orderBy('data_envio', 'desc')->paginate(20);

        return response()->json($justificativas, 200);
    }

    /**
     * Aprova ou rejeita uma justificativa.
     */
    public function decidirJustificativa(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:aprovada,rejeitada',
            'observacao_gestor' => 'nullable|string|max:500',
        ]);

        $gestor = $request->user()->gestor;

        $justificativa = Justificativa::with('ponto')
            ->whereHas('funcionario', fn ($q) => $q->where('empresa_id', $gestor?->empresa_id))
            ->findOrFail($id);

        $justificativa->update([
            'gestor_id' => $gestor->id,
            'status' => $validated['status'],
            'decidido_em' => Carbon::now(),
            'observacao_gestor' => $validated['observacao_gestor'] ?? null,
        ]);

        // Se aprovada e associada a um ponto fora do raio, altera status do ponto para ajustado/valido
        if ($validated['status'] === 'aprovada' && $justificativa->ponto) {
            $justificativa->ponto->update(['status' => 'ajustado']);
            $this->bancoHorasService->sincronizarBancoHoras($justificativa->funcionario, Carbon::parse($justificativa->ponto->data_hora));
        }

        return response()->json([
            'message' => "Justificativa {$validated['status']} com sucesso.",
            'justificativa' => $justificativa,
        ], 200);
    }

    /**
     * Lista solicitações de ajuste de horário.
     */
    public function ajustes(Request $request): JsonResponse
    {
        $gestor = $request->user()->gestor;
        $status = $request->query('status', 'pendente');

        $query = AjustePonto::with(['solicitante.user', 'ponto'])
            ->whereHas('solicitante', fn ($q) => $q->where('empresa_id', $gestor?->empresa_id));

        if ($status !== 'todas') {
            $query->where('status', $status);
        }

        $ajustes = $query->orderBy('data_solicitacao', 'desc')->paginate(20);

        return response()->json($ajustes, 200);
    }

    /**
     * Aprova ou rejeita solicitação de ajuste de horário.
     */
    public function decidirAjuste(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:aprovada,rejeitada',
            'observacao_decisao' => 'nullable|string|max:255',
        ]);

        $gestor = $request->user()->gestor;

        $ajuste = AjustePonto::with('ponto')
            ->whereHas('solicitante', fn ($q) => $q->where('empresa_id', $gestor?->empresa_id))
            ->findOrFail($id);

        $ajuste->update([
            'gestor_id' => $gestor->id,
            'status' => $validated['status'],
            'decidido_em' => Carbon::now(),
            'observacao_decisao' => $validated['observacao_decisao'] ?? null,
        ]);

        if ($validated['status'] === 'aprovada' && $ajuste->ponto) {
            $ajuste->ponto->update([
                'data_hora' => $ajuste->novo_horario,
                'status' => 'ajustado',
            ]);
            $this->bancoHorasService->sincronizarBancoHoras($ajuste->solicitante, Carbon::parse($ajuste->novo_horario));
        }

        return response()->json([
            'message' => "Ajuste de ponto {$validated['status']} com sucesso.",
            'ajuste' => $ajuste,
        ], 200);
    }

    /**
     * Lista os funcionários da empresa e seu status atual.
     */
    public function funcionarios(Request $request): JsonResponse
    {
        $gestor = $request->user()->gestor;

        $funcionarios = Funcionario::with(['user', 'bancoHoras' => function ($q) {
            $q->where('mes_referencia', Carbon::now()->startOfMonth()->toDateString());
        }])
            ->where('empresa_id', $gestor?->empresa_id)
            ->get();

        return response()->json($funcionarios, 200);
    }
}
