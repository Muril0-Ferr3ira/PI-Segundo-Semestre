<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AjustePonto;
use App\Models\BiometriaFacial;
use App\Models\Empresa;
use App\Models\Funcionario;
use App\Models\Justificativa;
use App\Models\Ponto;
use App\Models\User;
use App\Services\BancoHorasService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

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
        $empresaId = $this->resolveEmpresaId($user);

        if (!$empresaId) {
            return $this->empresaNaoLocalizada();
        }

        $totalFuncionarios = Funcionario::where('id_empresa', $empresaId)->count();

        $hojeInicio = Carbon::today()->startOfDay();
        $hojeFim = Carbon::today()->endOfDay();

        $funcionariosComPontoHoje = Ponto::whereHas('funcionario', fn ($q) => $q->where('id_empresa', $empresaId))
            ->whereBetween('data_hora', [$hojeInicio, $hojeFim])
            ->distinct('id_funcionario')
            ->count('id_funcionario');

        $justificativasPendentes = Justificativa::whereHas('funcionario', fn ($q) => $q->where('id_empresa', $empresaId))
            ->where('status', 'pendente')
            ->count();

        $ajustesPendentes = AjustePonto::whereHas('solicitante', fn ($q) => $q->where('id_empresa', $empresaId))
            ->where('status', 'pendente')
            ->count();

        $empresa = Empresa::find($empresaId);

        return response()->json([
            'resumo' => [
                'total_equipe' => $totalFuncionarios,
                'pontos_hoje' => $funcionariosComPontoHoje,
                'ausentes_hoje' => max(0, $totalFuncionarios - $funcionariosComPontoHoje),
                'justificativas_pendentes' => $justificativasPendentes,
                'ajustes_pendentes' => $ajustesPendentes,
            ],
            'departamento' => $user->gestor?->departamento ?? 'Administração Geral',
            'empresa' => $empresa,
        ], 200);
    }

    /**
     * Lista justificativas pendentes ou filtradas para aprovação.
     */
    public function justificativas(Request $request): JsonResponse
    {
        $empresaId = $this->resolveEmpresaId($request->user());
        if (!$empresaId) {
            return $this->empresaNaoLocalizada();
        }

        $status = $request->query('status', 'pendente');

        $query = Justificativa::with(['funcionario.user', 'ponto'])
            ->whereHas('funcionario', fn ($q) => $q->where('id_empresa', $empresaId));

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

        $user = $request->user();
        $empresaId = $this->resolveEmpresaId($user);
        if (!$empresaId) {
            return $this->empresaNaoLocalizada();
        }

        $justificativa = Justificativa::with(['ponto', 'funcionario'])
            ->whereHas('funcionario', fn ($q) => $q->where('id_empresa', $empresaId))
            ->findOrFail($id);

        if ($justificativa->status !== 'pendente') {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/conflict',
                'title' => 'Justificativa já analisada',
                'status' => 409,
                'detail' => "Esta justificativa já foi marcada como '{$justificativa->status}'.",
            ], 409);
        }

        DB::transaction(function () use ($justificativa, $user, $validated) {
            $justificativa->update([
                'id_gestor' => $user->gestor?->id_gestor,
                'status' => $validated['status'],
                'decidido_em' => Carbon::now(),
                'observacao_gestor' => $validated['observacao_gestor'] ?? null,
            ]);

            if ($validated['status'] === 'aprovada' && $justificativa->ponto) {
                $justificativa->ponto->update(['status' => 'ajustado']);
                $this->bancoHorasService->sincronizarBancoHoras(
                    $justificativa->funcionario,
                    Carbon::parse($justificativa->ponto->data_hora)
                );
            }
        });

        return response()->json([
            'message' => "Justificativa {$validated['status']} com sucesso.",
            'justificativa' => $justificativa->fresh(['funcionario.user', 'ponto']),
        ], 200);
    }

    /**
     * Lista solicitações de ajuste de horário.
     */
    public function ajustes(Request $request): JsonResponse
    {
        $empresaId = $this->resolveEmpresaId($request->user());
        if (!$empresaId) {
            return $this->empresaNaoLocalizada();
        }

        $status = $request->query('status', 'pendente');

        $query = AjustePonto::with(['solicitante.user', 'ponto'])
            ->whereHas('solicitante', fn ($q) => $q->where('id_empresa', $empresaId));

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

        $user = $request->user();
        $empresaId = $this->resolveEmpresaId($user);
        if (!$empresaId) {
            return $this->empresaNaoLocalizada();
        }

        $ajuste = AjustePonto::with(['ponto', 'solicitante'])
            ->whereHas('solicitante', fn ($q) => $q->where('id_empresa', $empresaId))
            ->findOrFail($id);

        if ($ajuste->status !== 'pendente') {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/conflict',
                'title' => 'Ajuste já analisado',
                'status' => 409,
                'detail' => "Esta solicitação de ajuste já foi marcada como '{$ajuste->status}'.",
            ], 409);
        }

        DB::transaction(function () use ($ajuste, $user, $validated) {
            $ajuste->update([
                'id_gestor' => $user->gestor?->id_gestor,
                'status' => $validated['status'],
                'decidido_em' => Carbon::now(),
                'observacao_decisao' => $validated['observacao_decisao'] ?? null,
            ]);

            if ($validated['status'] === 'aprovada' && $ajuste->ponto) {
                $dataAnterior = Carbon::parse($ajuste->horario_anterior);
                $dataNova = Carbon::parse($ajuste->novo_horario);

                $ajuste->ponto->update([
                    'data_hora' => $ajuste->novo_horario,
                    'status' => 'ajustado',
                ]);

                $this->bancoHorasService->sincronizarBancoHoras($ajuste->solicitante, $dataNova);
                if ($dataAnterior->format('Y-m') !== $dataNova->format('Y-m')) {
                    $this->bancoHorasService->sincronizarBancoHoras($ajuste->solicitante, $dataAnterior);
                }
            }
        });

        return response()->json([
            'message' => "Ajuste de ponto {$validated['status']} com sucesso.",
            'ajuste' => $ajuste->fresh(['solicitante.user', 'ponto']),
        ], 200);
    }

    /**
     * Lista os funcionários da empresa com contagem de pontos de hoje e banco de horas do mês.
     */
    public function funcionarios(Request $request): JsonResponse
    {
        $empresaId = $this->resolveEmpresaId($request->user());
        if (!$empresaId) {
            return $this->empresaNaoLocalizada();
        }

        $hojeInicio = Carbon::today()->startOfDay();
        $hojeFim = Carbon::today()->endOfDay();

        $funcionarios = Funcionario::with([
            'user',
            'empresa',
            'bancoHoras' => function ($q) {
                $q->where('mes_referencia', Carbon::now()->startOfMonth()->toDateString());
            },
        ])
            ->withCount([
                'pontos as pontos_hoje_count' => fn ($q) => $q->whereBetween('data_hora', [$hojeInicio, $hojeFim]),
            ])
            ->where('id_empresa', $empresaId)
            ->orderBy('id_funcionario', 'asc')
            ->get();

        return response()->json($funcionarios, 200);
    }

    /**
     * Cadastra um novo funcionário na empresa do gestor.
     */
    public function criarFuncionario(Request $request): JsonResponse
    {
        $empresaId = $this->resolveEmpresaId($request->user());
        if (!$empresaId) {
            return $this->empresaNaoLocalizada();
        }

        $validated = $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|unique:usuario,email',
            'password' => 'required|string|min:6|max:100',
            'cargo' => 'required|string|max:100',
            'carga_horaria_diaria' => 'required|integer|min:60|max:720',
            'data_admissao' => 'required|date',
        ]);

        $funcionario = DB::transaction(function () use ($validated, $empresaId) {
            $user = User::create([
                'nome' => $validated['name'],
                'email' => mb_strtolower(trim($validated['email'])),
                'senha' => Hash::make($validated['password']),
                'role' => 'funcionario',
                'ativo' => true,
            ]);

            $novoFunc = Funcionario::create([
                'id_usuario' => $user->id_usuario,
                'id_empresa' => $empresaId,
                'cargo' => $validated['cargo'],
                'carga_horaria_diaria' => $validated['carga_horaria_diaria'],
                'data_admissao' => $validated['data_admissao'],
            ]);

            BiometriaFacial::create([
                'id_funcionario' => $novoFunc->id_funcionario,
                'foto_referencia_url' => '',
                'face_descriptor' => array_fill(0, 16, 0.05),
                'modelo_ia' => 'face-api.js',
                'ativo' => true,
            ]);

            return $novoFunc->load(['user', 'empresa']);
        });

        return response()->json([
            'message' => 'Colaborador cadastrado com sucesso.',
            'funcionario' => $funcionario,
        ], 201);
    }

    /**
     * Atualiza dados cadastrais, carga horária ou status ativo de um colaborador.
     */
    public function atualizarFuncionario(Request $request, int $id): JsonResponse
    {
        $empresaId = $this->resolveEmpresaId($request->user());
        if (!$empresaId) {
            return $this->empresaNaoLocalizada();
        }

        $funcionario = Funcionario::with('user')
            ->where('id_empresa', $empresaId)
            ->findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:120',
            'cargo' => 'sometimes|required|string|max:100',
            'carga_horaria_diaria' => 'sometimes|required|integer|min:60|max:720',
            'ativo' => 'sometimes|boolean',
            'data_desligamento' => 'nullable|date',
        ]);

        DB::transaction(function () use ($funcionario, $validated) {
            $userUpdates = [];
            if (array_key_exists('name', $validated)) {
                $userUpdates['nome'] = $validated['name'];
            }
            if (array_key_exists('ativo', $validated)) {
                $userUpdates['ativo'] = $validated['ativo'];
            }
            if (!empty($userUpdates)) {
                $funcionario->user->update($userUpdates);
            }

            $funcUpdates = array_intersect_key($validated, array_flip([
                'cargo',
                'carga_horaria_diaria',
                'data_desligamento',
            ]));
            if (!empty($funcUpdates)) {
                $funcionario->update($funcUpdates);
            }
        });

        return response()->json([
            'message' => 'Dados do colaborador atualizados com sucesso.',
            'funcionario' => $funcionario->fresh(['user', 'empresa']),
        ], 200);
    }

    /**
     * Consulta o espelho de ponto e banco de horas de um colaborador específico.
     */
    public function espelhoFuncionario(Request $request, int $id): JsonResponse
    {
        $empresaId = $this->resolveEmpresaId($request->user());
        if (!$empresaId) {
            return $this->empresaNaoLocalizada();
        }

        $funcionario = Funcionario::with('user')
            ->where('id_empresa', $empresaId)
            ->findOrFail($id);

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
            'funcionario' => [
                'id' => $funcionario->id_funcionario,
                'nome' => $funcionario->user->nome,
                'email' => $funcionario->user->email,
                'cargo' => $funcionario->cargo,
                'carga_horaria_diaria' => $funcionario->carga_horaria_diaria,
            ],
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
     * Retorna os dados e parâmetros de geofencing da empresa gerenciada.
     */
    public function obterEmpresa(Request $request): JsonResponse
    {
        $empresaId = $this->resolveEmpresaId($request->user());
        if (!$empresaId) {
            return $this->empresaNaoLocalizada();
        }

        $empresa = Empresa::findOrFail($empresaId);

        return response()->json(['empresa' => $empresa], 200);
    }

    /**
     * Atualiza nome, endereço, coordenadas e raio de tolerância da empresa.
     */
    public function atualizarEmpresa(Request $request): JsonResponse
    {
        $empresaId = $this->resolveEmpresaId($request->user());
        if (!$empresaId) {
            return $this->empresaNaoLocalizada();
        }

        $validated = $request->validate([
            'nome' => 'sometimes|required|string|max:150',
            'local_trabalho' => 'sometimes|required|string|max:255',
            'latitude' => 'sometimes|required|numeric|between:-90,90',
            'longitude' => 'sometimes|required|numeric|between:-180,180',
            'raio_permitido' => 'sometimes|required|integer|min:20|max:5000',
        ]);

        $empresa = Empresa::findOrFail($empresaId);
        $empresa->update($validated);

        return response()->json([
            'message' => 'Configurações da empresa e geofencing atualizadas com sucesso.',
            'empresa' => $empresa->fresh(),
        ], 200);
    }

    private function resolveEmpresaId(User $user): ?int
    {
        if ($user->gestor?->id_empresa) {
            return $user->gestor->id_empresa;
        }

        if ($user->role === 'admin') {
            return Empresa::value('id_empresa');
        }

        return null;
    }

    private function empresaNaoLocalizada(): JsonResponse
    {
        return response()->json([
            'type' => 'https://api.pontoazul.local/errors/not-found',
            'title' => 'Empresa não localizada',
            'status' => 404,
            'detail' => 'Nenhuma empresa vinculada ao gestor autenticado.',
        ], 404);
    }
}
