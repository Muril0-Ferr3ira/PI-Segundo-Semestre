<?php

namespace Database\Seeders;

use App\Models\BiometriaFacial;
use App\Models\Empresa;
use App\Models\Funcionario;
use App\Models\Gestor;
use App\Models\Ponto;
use App\Models\User;
use App\Services\BancoHorasService;
use App\Services\ComprovanteService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $defaultPassword = Hash::make('123456');

        // 1. Empresa ACME Matriz
        $empresa = Empresa::updateOrCreate(
            ['cnpj' => '12345678000199'],
            [
                'nome' => 'ACME Corporation & TechPonto',
                'local_trabalho' => 'Av. Central, 1000 - Centro Empresarial',
                'latitude' => -23.55052000,
                'longitude' => -46.63330800,
                'raio_permitido' => 150,
            ]
        );

        // 2. Usuário Administrador
        User::updateOrCreate(
            ['email' => 'admin@pontoazul.com.br'],
            [
                'nome' => 'Administrador do Sistema',
                'senha' => $defaultPassword,
                'role' => 'admin',
                'ativo' => true,
            ]
        );

        // 3. Usuário Gestor / RH
        $userGestor = User::updateOrCreate(
            ['email' => 'rh@acme.com.br'],
            [
                'nome' => 'Carlos Eduardo Gestor',
                'senha' => $defaultPassword,
                'role' => 'gestor',
                'ativo' => true,
            ]
        );

        Gestor::updateOrCreate(
            ['id_usuario' => $userGestor->id_usuario],
            [
                'id_empresa' => $empresa->id_empresa,
                'departamento' => 'Recursos Humanos / Gente & Gestão',
            ]
        );

        // 4. Usuária Funcionária Principal (Marina Silva)
        $userMarina = User::updateOrCreate(
            ['email' => 'marina@acme.com.br'],
            [
                'nome' => 'Marina Silva',
                'senha' => $defaultPassword,
                'role' => 'funcionario',
                'ativo' => true,
            ]
        );

        $funcMarina = Funcionario::updateOrCreate(
            ['id_usuario' => $userMarina->id_usuario],
            [
                'id_empresa' => $empresa->id_empresa,
                'cargo' => 'Analista de Produto Pleno',
                'carga_horaria_diaria' => 480,
                'data_admissao' => '2025-01-15',
            ]
        );

        // 5. Usuário Funcionário Secundário (João Silva)
        $userJoao = User::updateOrCreate(
            ['email' => 'joao.silva@techponto.com'],
            [
                'nome' => 'João da Silva',
                'senha' => $defaultPassword,
                'role' => 'funcionario',
                'ativo' => true,
            ]
        );

        $funcJoao = Funcionario::updateOrCreate(
            ['id_usuario' => $userJoao->id_usuario],
            [
                'id_empresa' => $empresa->id_empresa,
                'cargo' => 'Desenvolvedor Full Stack',
                'carga_horaria_diaria' => 480,
                'data_admissao' => '2026-02-01',
            ]
        );

        // 6. Biometria Facial de Referência
        $descriptorSimulado = array_fill(0, 16, 0.05);

        BiometriaFacial::updateOrCreate(
            ['id_funcionario' => $funcMarina->id_funcionario],
            [
                'foto_referencia_url' => 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300',
                'face_descriptor' => $descriptorSimulado,
                'modelo_ia' => 'face-api.js',
                'ativo' => true,
            ]
        );

        BiometriaFacial::updateOrCreate(
            ['id_funcionario' => $funcJoao->id_funcionario],
            [
                'foto_referencia_url' => 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300',
                'face_descriptor' => $descriptorSimulado,
                'modelo_ia' => 'face-api.js',
                'ativo' => true,
            ]
        );

        $comprovanteService = app(ComprovanteService::class);
        $bancoHorasService = app(BancoHorasService::class);

        $seedPonto = function (
            int $funcionarioId,
            string $tipo,
            Carbon $dataHora,
            float $lat,
            float $lon,
            float $distancia,
            float $score
        ) use ($comprovanteService): void {
            $existente = Ponto::where('id_funcionario', $funcionarioId)
                ->where('tipo', $tipo)
                ->where('data_hora', $dataHora)
                ->first();

            if ($existente) {
                return;
            }

            $nsr = $comprovanteService->gerarProximoNsr();
            $hash = $comprovanteService->gerarHashComprovante(
                $nsr,
                $funcionarioId,
                $tipo,
                $dataHora->toIso8601String(),
                $lat,
                $lon
            );

            Ponto::create([
                'nsr' => $nsr,
                'id_funcionario' => $funcionarioId,
                'tipo' => $tipo,
                'data_hora' => $dataHora,
                'registrado_em' => $dataHora,
                'latitude' => $lat,
                'longitude' => $lon,
                'distancia_calculada' => $distancia,
                'biometria_validada' => true,
                'score_biometria' => $score,
                'status' => 'valido',
                'hash_comprovante' => $hash,
            ]);
        };

        // 7. Pontos de ontem (jornada completa com +15min extras) e de hoje para Marina
        $ontem = Carbon::yesterday();
        $seedPonto($funcMarina->id_funcionario, 'entrada', $ontem->copy()->setHour(8)->setMinute(0)->setSecond(0), -23.55051200, -46.63330200, 10.2, 0.072);
        $seedPonto($funcMarina->id_funcionario, 'inicio_intervalo', $ontem->copy()->setHour(12)->setMinute(0)->setSecond(0), -23.55051400, -46.63330400, 11.4, 0.081);
        $seedPonto($funcMarina->id_funcionario, 'fim_intervalo', $ontem->copy()->setHour(13)->setMinute(0)->setSecond(0), -23.55051100, -46.63330100, 9.8, 0.076);
        $seedPonto($funcMarina->id_funcionario, 'saida', $ontem->copy()->setHour(17)->setMinute(15)->setSecond(0), -23.55051600, -46.63330600, 13.1, 0.088);

        $hoje = Carbon::today();
        $seedPonto($funcMarina->id_funcionario, 'entrada', $hoje->copy()->setHour(8)->setMinute(2)->setSecond(0), -23.55051000, -46.63330000, 12.5, 0.084);
        $seedPonto($funcMarina->id_funcionario, 'inicio_intervalo', $hoje->copy()->setHour(12)->setMinute(5)->setSecond(0), -23.55051500, -46.63330500, 15.0, 0.091);

        // 8. Banco de Horas do Mês sincronizado dinamicamente
        $bancoHorasService->sincronizarBancoHoras($funcMarina, Carbon::today());
        $bancoHorasService->sincronizarBancoHoras($funcJoao, Carbon::today());
    }
}
