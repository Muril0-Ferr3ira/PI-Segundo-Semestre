<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Funcionario;
use App\Models\Ponto;
use App\Services\BancoHorasService;
use App\Services\BiometriaService;
use App\Services\GeolocationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PontoController extends Controller
{
    public function __construct(
        protected GeolocationService $geoService,
        protected BiometriaService $biometriaService,
        protected BancoHorasService $bancoHorasService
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
                'title' => 'Perfil não localizado',
                'detail' => 'Usuário não vinculado como funcionário.',
            ], 404);
        }

        $hojeInicio = Carbon::today()->startOfDay();
        $hojeFim = Carbon::today()->endOfDay();

        $pontosHoje = Ponto::where('funcionario_id', $funcionario->id)
            ->whereBetween('data_hora', [$hojeInicio, $hojeFim])
            ->orderBy('data_hora', 'asc')
            ->get();

        // Determina a próxima batida lógica esperada
        $tiposRegistrados = $pontosHoje->pluck('tipo')->toArray();
        $proximoTipo = match (count($tiposRegistrados)) {
            0 => 'entrada',
            1 => 'inicio_intervalo',
            2 => 'fim_intervalo',
            3 => 'saida',
            default => 'concluido'
        };

        // Formatação dos 4 steps da jornada diária
        $timeline = [
            'entrada' => $pontosHoje->firstWhere('tipo', 'entrada'),
            'inicio_intervalo' => $pontosHoje->firstWhere('tipo', 'inicio_intervalo'),
            'fim_intervalo' => $pontosHoje->firstWhere('tipo', 'fim_intervalo'),
            'saida' => $pontosHoje->firstWhere('tipo', 'saida'),
        ];

        $minutosTrabalhados = $this->bancoHorasService->calcularMinutosTrabalhados($pontosHoje);
        $horas = intdiv($minutosTrabalhados, 60);
        $minutos = $minutosTrabalhados % 60;
        $totalHorasFormatado = sprintf('%02dh %02dmin', $horas, $minutos);

        $jornadaCompleta = count($tiposRegistrados) >= 4;

        return response()->json([
            'funcionario' => [
                'id' => $funcionario->id,
                'nome' => $user->name,
                'cargo' => $funcionario->cargo,
                'carga_horaria_diaria' => $funcionario->carga_horaria_diaria,
            ],
            'empresa' => [
                'nome' => $funcionario->empresa->nome,
                'local_trabalho' => $funcionario->empresa->local_trabalho,
                'latitude' => (float)$funcionario->empresa->latitude,
                'longitude' => (float)$funcionario->empresa->longitude,
                'raio_permitido' => $funcionario->empresa->raio_permitido,
            ],
            'jornada' => [
                'completa' => $jornadaCompleta,
                'proxima_etapa' => $proximoTipo,
                'total_minutos_hoje' => $minutosTrabalhados,
                'total_horas_formatado' => $totalHorasFormatado,
                'timeline' => $timeline,
            ],
            'pontos' => $pontosHoje,
        ], 200);
    }

    /**
     * Registra uma nova batida de ponto com validação de geolocalização e biometria.
     */
    public function registrar(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'tipo' => 'nullable|in:entrada,inicio_intervalo,fim_intervalo,saida',
            'latitude' => 'required|numeric',
            'longitude' => 'required|numeric',
            'foto_base64' => 'nullable|string',
            'face_descriptor' => 'nullable|array',
        ]);

        $user = $request->user();
        $funcionario = $user->funcionario?->load('empresa', 'biometria');

        if (!$funcionario) {
            return response()->json([
                'title' => 'Perfil não localizado',
                'detail' => 'Usuário não vinculado como funcionário.',
            ], 404);
        }

        $empresa = $funcionario->empresa;

        // 1. Cálculo de Distância (Haversine)
        $distancia = $this->geoService->calcularDistancia(
            (float)$validated['latitude'],
            (float)$validated['longitude'],
            (float)$empresa->latitude,
            (float)$empresa->longitude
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

        // 4. Tipo automático se não fornecido
        $tipo = $validated['tipo'] ?? null;
        if (!$tipo) {
            $qtdHoje = Ponto::where('funcionario_id', $funcionario->id)
                ->whereDate('data_hora', Carbon::today())
                ->count();

            $tipo = match ($qtdHoje) {
                0 => 'entrada',
                1 => 'inicio_intervalo',
                2 => 'fim_intervalo',
                default => 'saida',
            };
        }

        // 5. Salva foto mock/storage se enviada
        $fotoUrl = null;
        if (!empty($validated['foto_base64'])) {
            $fotoUrl = 'data:image/jpeg;base64,' . substr($validated['foto_base64'], 0, 50) . '...';
        }

        // 6. Registro do Ponto
        $ponto = Ponto::create([
            'funcionario_id' => $funcionario->id,
            'tipo' => $tipo,
            'data_hora' => Carbon::now(),
            'registrado_em' => Carbon::now(),
            'latitude' => $validated['latitude'],
            'longitude' => $validated['longitude'],
            'distancia_calculada' => $distancia,
            'foto_batida_url' => $fotoUrl,
            'score_biometria' => $biometriaResult['score'],
            'biometria_validada' => $biometriaResult['valido'],
            'status' => $status,
        ]);

        // 7. Atualiza banco de horas
        $this->bancoHorasService->sincronizarBancoHoras($funcionario, Carbon::now());

        $statusCode = $status === 'fora_do_raio' ? 422 : 201;

        return response()->json([
            'message' => match ($status) {
                'valido' => 'Ponto registrado com sucesso!',
                'fora_do_raio' => 'Atenção: Ponto registrado fora do raio permitido da empresa.',
                'biometria_invalida' => 'Falha na validação biométrica facial.',
                default => 'Ponto registrado.'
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
     * Histórico de pontos com filtros de data.
     */
    public function historico(Request $request): JsonResponse
    {
        $user = $request->user();
        $funcionario = $user->funcionario;

        if (!$funcionario) {
            return response()->json(['detail' => 'Funcionário não encontrado'], 404);
        }

        $query = Ponto::where('funcionario_id', $funcionario->id)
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
}
