<?php

namespace Database\Seeders;

use App\Models\BancoHoras;
use App\Models\BiometriaFacial;
use App\Models\Empresa;
use App\Models\Funcionario;
use App\Models\Gestor;
use App\Models\Ponto;
use App\Models\User;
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
                'raio_permitido' => 150, // 150 metros
            ]
        );

        // 2. Usuário Administrador
        User::updateOrCreate(
            ['email' => 'admin@pontoazul.com.br'],
            [
                'name' => 'Administrador do Sistema',
                'password' => $defaultPassword,
                'role' => 'admin',
                'ativo' => true,
            ]
        );

        // 3. Usuário Gestor / RH
        $userGestor = User::updateOrCreate(
            ['email' => 'rh@acme.com.br'],
            [
                'name' => 'Carlos Eduardo Gestor',
                'password' => $defaultPassword,
                'role' => 'gestor',
                'ativo' => true,
            ]
        );

        $gestor = Gestor::updateOrCreate(
            ['user_id' => $userGestor->id],
            [
                'empresa_id' => $empresa->id,
                'departamento' => 'Recursos Humanos / Gente & Gestão',
            ]
        );

        // 4. Usuária Funcionária Principal (Marina Silva - Conforme Telas do Protótipo)
        $userMarina = User::updateOrCreate(
            ['email' => 'marina@acme.com.br'],
            [
                'name' => 'Marina Silva',
                'password' => $defaultPassword,
                'role' => 'funcionario',
                'ativo' => true,
            ]
        );

        $funcMarina = Funcionario::updateOrCreate(
            ['user_id' => $userMarina->id],
            [
                'empresa_id' => $empresa->id,
                'cargo' => 'Analista de Produto Pleno',
                'carga_horaria_diaria' => 480, // 8 horas
                'data_admissao' => '2025-01-15',
            ]
        );

        // 5. Usuário Funcionário Secundário (João Silva)
        $userJoao = User::updateOrCreate(
            ['email' => 'joao.silva@techponto.com'],
            [
                'name' => 'João da Silva',
                'password' => $defaultPassword,
                'role' => 'funcionario',
                'ativo' => true,
            ]
        );

        $funcJoao = Funcionario::updateOrCreate(
            ['user_id' => $userJoao->id],
            [
                'empresa_id' => $empresa->id,
                'cargo' => 'Desenvolvedor Full Stack',
                'carga_horaria_diaria' => 480,
                'data_admissao' => '2026-02-01',
            ]
        );

        // 6. Biometria Facial de Referência
        $descriptorSimulado = array_fill(0, 16, 0.05);

        BiometriaFacial::updateOrCreate(
            ['funcionario_id' => $funcMarina->id],
            [
                'foto_referencia_url' => 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300',
                'face_descriptor' => $descriptorSimulado,
                'modelo_ia' => 'face-api.js',
                'ativo' => true,
            ]
        );

        BiometriaFacial::updateOrCreate(
            ['funcionario_id' => $funcJoao->id],
            [
                'foto_referencia_url' => 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300',
                'face_descriptor' => $descriptorSimulado,
                'modelo_ia' => 'face-api.js',
                'ativo' => true,
            ]
        );

        // 7. Pontos Iniciais de Teste para Marina (2 batidas do dia: Entrada 08:02 e Saída Almoço 12:05)
        Ponto::firstOrCreate(
            [
                'funcionario_id' => $funcMarina->id,
                'tipo' => 'entrada',
                'data_hora' => Carbon::today()->setHour(8)->setMinute(2),
            ],
            [
                'registrado_em' => Carbon::today()->setHour(8)->setMinute(2),
                'latitude' => -23.55051000,
                'longitude' => -46.63330000,
                'distancia_calculada' => 12.5,
                'biometria_validada' => true,
                'score_biometria' => 0.084,
                'status' => 'valido',
            ]
        );

        Ponto::firstOrCreate(
            [
                'funcionario_id' => $funcMarina->id,
                'tipo' => 'inicio_intervalo',
                'data_hora' => Carbon::today()->setHour(12)->setMinute(5),
            ],
            [
                'registrado_em' => Carbon::today()->setHour(12)->setMinute(5),
                'latitude' => -23.55051500,
                'longitude' => -46.63330500,
                'distancia_calculada' => 15.0,
                'biometria_validada' => true,
                'score_biometria' => 0.091,
                'status' => 'valido',
            ]
        );

        // 8. Banco de Horas do Mês
        BancoHoras::updateOrCreate(
            [
                'funcionario_id' => $funcMarina->id,
                'mes_referencia' => Carbon::today()->startOfMonth()->toDateString(),
            ],
            [
                'minutos_trabalhados' => 243, // 4h 03min
                'minutos_extras' => 0,
                'minutos_devidos' => 237,
                'saldo_minutos' => -237,
                'fechado' => false,
            ]
        );
    }
}
