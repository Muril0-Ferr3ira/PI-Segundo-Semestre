<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ponto;
use App\Services\BiometriaService;
use App\Services\ComprovanteService;
use App\Services\GeolocationService;
use App\Services\JornadaService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class PontoController extends Controller
{
    private const ORDEM_ETAPAS = ['entrada', 'inicio_intervalo', 'fim_intervalo', 'saida'];

    public function __construct(
        protected GeolocationService $geoService,
        protected BiometriaService $biometriaService,
        protected JornadaService $jornadaService,
        protected ComprovanteService $comprovanteService
    ) {}

    /**
     * Retorna os dados do ponto para o dia de hoje, linha do tempo e status atual.
     */
    public function hoje(Request $request): JsonResponse
    {
        $user = $request->user();
        $funcionario = $user->funcionario?->load('empresa');

        if (!$funcionario) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/not-found',
                'title' => 'Perfil não localizado',
                'status' => 404,
                'detail' => 'Usuário não vinculado como funcionário.',
            ], 404);
        }

        $hojeInicio = Carbon::today()->startOfDay();
        $hojeFim = Carbon::today()->endOfDay();

        $pontosHoje = Ponto::where('id_funcionario', $funcionario->id_funcionario)
            ->whereBetween('data_hora', [$hojeInicio, $hojeFim])
            ->orderBy('data_hora', 'asc')
            ->get();

        $tiposRegistrados = $pontosHoje->pluck('tipo')->toArray();
        $proximoTipo = collect(self::ORDEM_ETAPAS)
            ->first(fn (string $etapa) => !in_array($etapa, $tiposRegistrados, true)) ?? 'concluido';

        $timeline = [
            'entrada' => $pontosHoje->firstWhere('tipo', 'entrada'),
            'inicio_intervalo' => $pontosHoje->firstWhere('tipo', 'inicio_intervalo'),
            'fim_intervalo' => $pontosHoje->firstWhere('tipo', 'fim_intervalo'),
            'saida' => $pontosHoje->firstWhere('tipo', 'saida'),
        ];

        $minutosTrabalhados = $this->jornadaService->calcularMinutosTrabalhados($pontosHoje);
        $jornadaCompleta = $proximoTipo === 'concluido';

        return response()->json([
            'funcionario' => [
                'id' => $funcionario->id_funcionario,
                'nome' => $user->nome,
                'cargo' => $funcionario->cargo,
                'carga_horaria_diaria' => $funcionario->carga_horaria_diaria,
            ],
            'empresa' => [
                'nome' => $funcionario->empresa->nome,
                'local_trabalho' => $funcionario->empresa->local_trabalho,
                'latitude' => (float) $funcionario->empresa->latitude,
                'longitude' => (float) $funcionario->empresa->longitude,
                'raio_permitido' => $funcionario->empresa->raio_permitido,
            ],
            'jornada' => [
                'completa' => $jornadaCompleta,
                'proxima_etapa' => $proximoTipo,
                'total_minutos_hoje' => $minutosTrabalhados,
                'total_horas_formatado' => $this->jornadaService->formatarMinutos($minutosTrabalhados),
                'timeline' => $timeline,
            ],
            'pontos' => $pontosHoje,
        ], 200);
    }

    /**
     * Registra uma nova batida de ponto com validação de geolocalização, biometria e geração de NSR/hash.
     */
    public function registrar(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'tipo' => 'nullable|in:entrada,inicio_intervalo,fim_intervalo,saida',
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'foto_base64' => 'nullable|string|max:2000000',
            'face_descriptor' => 'nullable|array',
        ]);

        $user = $request->user();
        $funcionario = $user->funcionario?->load('empresa', 'biometria');

        if (!$funcionario) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/not-found',
                'title' => 'Perfil não localizado',
                'status' => 404,
                'detail' => 'Usuário não vinculado como funcionário.',
            ], 404);
        }

        $hojeInicio = Carbon::today()->startOfDay();
        $hojeFim = Carbon::today()->endOfDay();

        $tiposRegistradosHoje = Ponto::where('id_funcionario', $funcionario->id_funcionario)
            ->whereBetween('data_hora', [$hojeInicio, $hojeFim])
            ->pluck('tipo')
            ->toArray();

        $tipo = $validated['tipo'] ?? collect(self::ORDEM_ETAPAS)
            ->first(fn (string $etapa) => !in_array($etapa, $tiposRegistradosHoje, true));

        if (!$tipo || in_array($tipo, $tiposRegistradosHoje, true)) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/conflict',
                'title' => 'Jornada ou etapa já registrada',
                'status' => 409,
                'detail' => $tipo
                    ? "A batida do tipo '{$tipo}' já foi registrada hoje."
                    : 'Todas as 4 batidas da jornada de hoje já foram concluídas.',
            ], 409);
        }

        $empresa = $funcionario->empresa;

        // 1. Cálculo de Distância (Haversine)
        $distancia = $this->geoService->calcularDistancia(
            (float) $validated['latitude'],
            (float) $validated['longitude'],
            (float) $empresa->latitude,
            (float) $empresa->longitude
        );

        $dentroDoRaio = $distancia <= $empresa->raio_permitido;

        // 2. Validação Biometria Facial
        $faceRef = $funcionario->biometria?->face_descriptor;
        $faceApresentada = $validated['face_descriptor'] ?? null;
        $biometriaResult = $this->biometriaService->validarFace($faceApresentada, $faceRef);

        // 3. Determinação de Status
        if (!$dentroDoRaio) {
            $status = 'fora_do_raio';
        } elseif (!$biometriaResult['valido']) {
            $status = 'biometria_invalida';
        } else {
            $status = 'valido';
        }

        // 4. Armazenamento opcional da captura facial se for data URI válida
        $fotoUrl = $this->armazenarFotoBase64($validated['foto_base64'] ?? null, $funcionario->id_funcionario);

        // 5. Registro atômico do Ponto com NSR e Hash Portaria 671
        $agora = Carbon::now();
        $ponto = DB::transaction(function () use ($funcionario, $tipo, $agora, $validated, $distancia, $fotoUrl, $biometriaResult, $status) {
            $nsr = $this->comprovanteService->gerarProximoNsr();
            $hash = $this->comprovanteService->gerarHashComprovante(
                $nsr,
                $funcionario->id_funcionario,
                $tipo,
                $agora->toIso8601String(),
                (float) $validated['latitude'],
                (float) $validated['longitude']
            );

            $novoPonto = Ponto::create([
                'nsr' => $nsr,
                'id_funcionario' => $funcionario->id_funcionario,
                'tipo' => $tipo,
                'data_hora' => $agora,
                'registrado_em' => $agora,
                'latitude' => $validated['latitude'],
                'longitude' => $validated['longitude'],
                'distancia_calculada' => $distancia,
                'foto_batida_url' => $fotoUrl,
                'score_biometria' => $biometriaResult['score'],
                'biometria_validada' => $biometriaResult['valido'],
                'status' => $status,
                'hash_comprovante' => $hash,
            ]);

            $novoPonto->refresh();

            return $novoPonto;
        });

        $statusCode = in_array($status, ['fora_do_raio', 'biometria_invalida'], true) ? 422 : 201;

        return response()->json([
            'message' => match ($status) {
                'valido' => 'Ponto registrado com sucesso!',
                'fora_do_raio' => 'Atenção: Ponto registrado fora do raio permitido da empresa.',
                'biometria_invalida' => 'Falha na validação biométrica facial.',
                default => 'Ponto registrado.',
            },
            'status' => $status,
            'dentro_do_raio' => $dentroDoRaio,
            'distancia_calculada_metros' => $distancia,
            'raio_permitido_metros' => $empresa->raio_permitido,
            'biometria' => $biometriaResult,
            'ponto' => $ponto,
        ], $statusCode);
    }

    /**
     * Retorna o comprovante digital oficial (Portaria MTE 671/2021) de um registro de ponto.
     */
    public function comprovante(Request $request, int $id): JsonResponse
    {
        $ponto = Ponto::with(['funcionario.user', 'funcionario.empresa'])->findOrFail($id);
        $user = $request->user();

        $ehDono = $user->funcionario && $ponto->id_funcionario === $user->funcionario->id_funcionario;
        $ehGestorMesmaEmpresa = $user->isGestor() && (
            $user->role === 'admin' ||
            $user->gestor?->id_empresa === $ponto->funcionario?->id_empresa
        );

        if (!$ehDono && !$ehGestorMesmaEmpresa) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/forbidden',
                'title' => 'Acesso negado',
                'status' => 403,
                'detail' => 'Você não tem permissão para visualizar este comprovante.',
            ], 403);
        }

        $funcionario = $ponto->funcionario;
        $empresa = $funcionario->empresa;
        $nsr = $ponto->nsr ?? $ponto->id_ponto;
        $hash = $ponto->hash_comprovante ?? $this->comprovanteService->gerarHashComprovante(
            $nsr,
            $ponto->id_funcionario,
            $ponto->tipo,
            Carbon::parse($ponto->data_hora)->toIso8601String(),
            (float) $ponto->latitude,
            (float) $ponto->longitude
        );

        return response()->json([
            'comprovante' => [
                'titulo' => 'Comprovante de Registro de Ponto do Trabalhador (REP-P)',
                'portaria' => 'Portaria MTE 671/2021',
                'nsr' => $nsr,
                'nsr_formatado' => str_pad((string) $nsr, 9, '0', STR_PAD_LEFT),
                'hash_comprovante' => $hash,
                'ponto_id' => $ponto->id_ponto,
                'tipo' => $ponto->tipo,
                'data_hora' => Carbon::parse($ponto->data_hora)->toIso8601String(),
                'status' => $ponto->status,
                'latitude' => $ponto->latitude,
                'longitude' => $ponto->longitude,
                'distancia_calculada' => $ponto->distancia_calculada,
                'biometria_validada' => $ponto->biometria_validada,
                'score_biometria' => $ponto->score_biometria,
                'empresa' => [
                    'nome' => $empresa->nome,
                    'cnpj' => $empresa->cnpj,
                    'local_trabalho' => $empresa->local_trabalho,
                ],
                'funcionario' => [
                    'id' => $funcionario->id_funcionario,
                    'nome' => $funcionario->user->nome,
                    'email' => $funcionario->user->email,
                    'cargo' => $funcionario->cargo,
                    'matricula' => 'ACME-' . str_pad((string) $funcionario->user->id_usuario, 4, '0', STR_PAD_LEFT),
                ],
            ],
        ], 200);
    }

    /**
     * Espelho de ponto mensal agrupado por dia com total de horas trabalhadas.
     */
    public function espelho(Request $request): JsonResponse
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

        $pontosPorDia = Ponto::where('id_funcionario', $funcionario->id_funcionario)
            ->whereBetween('data_hora', [$mes->copy()->startOfMonth(), $mes->copy()->endOfMonth()])
            ->orderBy('data_hora', 'asc')
            ->get()
            ->groupBy(fn ($p) => Carbon::parse($p->data_hora)->toDateString());

        $espelho = [];
        $totalMinutosMes = 0;
        $totalRegistros = 0;

        foreach ($pontosPorDia as $data => $registros) {
            $minutos = $this->jornadaService->calcularMinutosTrabalhados($registros);
            $totalMinutosMes += $minutos;
            $totalRegistros += $registros->count();

            $espelho[] = [
                'data' => $data,
                'dia_semana' => Carbon::parse($data)->translatedFormat('l'),
                'minutos_trabalhados' => $minutos,
                'horas_formatadas' => $this->jornadaService->formatarMinutos($minutos),
                'registros' => $registros,
            ];
        }

        return response()->json([
            'mes_referencia' => $mes->format('Y-m'),
            'resumo' => [
                'total_registros' => $totalRegistros,
                'dias_trabalhados' => $pontosPorDia->count(),
                'minutos_trabalhados' => $totalMinutosMes,
                'horas_formatadas' => $this->jornadaService->formatarMinutos($totalMinutosMes),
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

        $pontos = Ponto::where('id_funcionario', $funcionario->id_funcionario)
            ->whereBetween('data_hora', [$mes->copy()->startOfMonth(), $mes->copy()->endOfMonth()])
            ->orderBy('data_hora', 'asc')
            ->get();

        $totalMinutos = 0;
        foreach ($pontos->groupBy(fn ($p) => Carbon::parse($p->data_hora)->toDateString()) as $registrosDia) {
            $totalMinutos += $this->jornadaService->calcularMinutosTrabalhados($registrosDia);
        }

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
        $linhas[] = 'Competência;' . $mes->format('Y-m');
        $linhas[] = 'Total Trabalhado no Mês;' . $this->jornadaService->formatarMinutos($totalMinutos);

        $csv = implode("\r\n", $linhas) . "\r\n";
        $filename = 'espelho-ponto-' . $mes->format('Y-m') . '.csv';

        return response($csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }

    /**
     * Histórico de pontos com filtros de data.
     */
    public function historico(Request $request): JsonResponse
    {
        $user = $request->user();
        $funcionario = $user->funcionario;

        if (!$funcionario) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/not-found',
                'title' => 'Perfil não localizado',
                'status' => 404,
                'detail' => 'Funcionário não encontrado.',
            ], 404);
        }

        $query = Ponto::where('id_funcionario', $funcionario->id_funcionario)
            ->with('justificativa');

        if ($request->filled('data_inicio')) {
            $query->whereDate('data_hora', '>=', $request->query('data_inicio'));
        }

        if ($request->filled('data_fim')) {
            $query->whereDate('data_hora', '<=', $request->query('data_fim'));
        }

        $pontos = $query->orderBy('data_hora', 'desc')
            ->paginate($request->query('per_page', 20));

        return response()->json($pontos, 200);
    }

    private function armazenarFotoBase64(?string $fotoBase64, int $funcionarioId): ?string
    {
        if (empty($fotoBase64) || !preg_match('/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/', $fotoBase64, $matches)) {
            return null;
        }

        $bytes = base64_decode($matches[2], true);
        if ($bytes === false) {
            return null;
        }

        $ext = $matches[1] === 'jpeg' ? 'jpg' : $matches[1];
        $path = "pontos/ponto_{$funcionarioId}_" . uniqid('', true) . ".{$ext}";
        Storage::disk('public')->put($path, $bytes);

        return '/storage/' . $path;
    }
}
