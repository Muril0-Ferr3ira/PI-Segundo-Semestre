<?php

namespace Tests\Feature;

use App\Models\Ponto;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PontoApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();
    }

    public function test_login_com_credenciais_validas_retorna_token(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'marina@acme.com.br',
            'password' => '123456',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'message',
                'token',
                'user' => ['id', 'nome', 'email', 'role'],
            ]);
    }

    public function test_login_com_senha_invalida_retorna_401(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'marina@acme.com.br',
            'password' => 'senha_errada',
        ]);

        $response->assertStatus(401)
            ->assertJsonPath('status', 401);
    }

    public function test_login_usuario_inativo_retorna_403(): void
    {
        $user = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $user->update(['ativo' => false]);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'marina@acme.com.br',
            'password' => '123456',
        ]);

        $response->assertStatus(403)
            ->assertJsonPath('status', 403);
    }

    public function test_funcionario_consegue_consultar_jornada_de_hoje(): void
    {
        $user = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $token = $user->createToken('test_token')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/pontos/hoje');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'funcionario' => ['id', 'nome', 'cargo', 'carga_horaria_diaria'],
                'empresa' => ['nome', 'latitude', 'longitude', 'raio_permitido'],
                'jornada' => ['completa', 'proxima_etapa', 'total_minutos_hoje', 'timeline'],
            ]);
    }

    public function test_funcionario_registra_ponto_no_raio_gera_nsr_e_hash_comprovante(): void
    {
        $user = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $token = $user->createToken('test_token')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/pontos/registrar', [
                'latitude' => -23.55052000,
                'longitude' => -46.63330800,
                'face_descriptor' => array_fill(0, 16, 0.05),
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'valido')
            ->assertJsonPath('dentro_do_raio', true);

        $ponto = $response->json('ponto');
        $this->assertNotNull($ponto['nsr']);
        $this->assertEquals(64, strlen($ponto['hash_comprovante']));
    }

    public function test_funcionario_registra_ponto_fora_do_raio_recebe_status_alerta(): void
    {
        $user = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $token = $user->createToken('test_token')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/pontos/registrar', [
                'latitude' => -23.70000000,
                'longitude' => -46.80000000,
            ]);

        $response->assertStatus(422)
            ->assertJsonPath('status', 'fora_do_raio')
            ->assertJsonPath('dentro_do_raio', false);
    }

    public function test_funcionario_registra_ponto_biometria_invalida_retorna_422(): void
    {
        $user = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $token = $user->createToken('test_token')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/pontos/registrar', [
                'latitude' => -23.55052000,
                'longitude' => -46.63330800,
                'face_descriptor' => array_fill(0, 16, 0.90),
            ]);

        $response->assertStatus(422)
            ->assertJsonPath('status', 'biometria_invalida');
    }

    public function test_bloqueia_batida_duplicada_ou_jornada_completa_com_409(): void
    {
        $user = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $token = $user->createToken('test_token')->plainTextToken;

        $dup = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/pontos/registrar', [
                'tipo' => 'entrada',
                'latitude' => -23.55052000,
                'longitude' => -46.63330800,
            ]);
        $dup->assertStatus(409);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/pontos/registrar', [
                'latitude' => -23.55052000,
                'longitude' => -46.63330800,
            ])->assertStatus(201);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/pontos/registrar', [
                'latitude' => -23.55052000,
                'longitude' => -46.63330800,
            ])->assertStatus(201);

        $quinta = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/pontos/registrar', [
                'latitude' => -23.55052000,
                'longitude' => -46.63330800,
            ]);
        $quinta->assertStatus(409);
    }

    public function test_comprovante_acessivel_pelo_dono_e_bloqueado_para_outro_funcionario(): void
    {
        $marina = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $joao = User::where('email', 'joao.silva@techponto.com')->firstOrFail();

        $pontoMarina = Ponto::where('id_funcionario', $marina->funcionario->id_funcionario)->firstOrFail();

        $tokenMarina = $marina->createToken('t1')->plainTextToken;
        $tokenJoao = $joao->createToken('t2')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$tokenMarina}")
            ->getJson("/api/v1/pontos/{$pontoMarina->id_ponto}/comprovante")
            ->assertStatus(200)
            ->assertJsonStructure([
                'comprovante' => ['nsr', 'nsr_formatado', 'hash_comprovante', 'empresa', 'funcionario'],
            ]);

        $this->app['auth']->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$tokenJoao}")
            ->getJson("/api/v1/pontos/{$pontoMarina->id_ponto}/comprovante")
            ->assertStatus(403);
    }

    public function test_espelho_e_exportacao_csv_retornam_dados_validos(): void
    {
        $marina = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $token = $marina->createToken('t1')->plainTextToken;

        $mes = Carbon::today()->format('Y-m');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/pontos/espelho?mes={$mes}")
            ->assertStatus(200)
            ->assertJsonStructure([
                'mes_referencia',
                'resumo' => ['total_registros', 'dias_trabalhados', 'minutos_trabalhados', 'horas_formatadas'],
                'espelho_ponto',
            ]);

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->get("/api/v1/pontos/exportar?mes={$mes}");

        $response->assertStatus(200);
        $this->assertStringContainsString('text/csv', $response->headers->get('Content-Type'));
        $this->assertStringContainsString('Data;Dia;Tipo;Horario;Distancia_m;Status;NSR;Hash_Comprovante', $response->getContent());
    }

    public function test_justificativa_bloqueia_ponto_de_terceiro_e_duplicidade(): void
    {
        $marina = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $joao = User::where('email', 'joao.silva@techponto.com')->firstOrFail();

        $pontoMarina = Ponto::where('id_funcionario', $marina->funcionario->id_funcionario)->firstOrFail();
        $tokenMarina = $marina->createToken('t1')->plainTextToken;
        $tokenJoao = $joao->createToken('t2')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$tokenJoao}")
            ->postJson('/api/v1/justificativas', [
                'ponto_id' => $pontoMarina->id_ponto,
                'tipo' => 'Visita externa',
                'descricao' => 'Tentativa indevida de justificar ponto alheio.',
            ])->assertStatus(403);

        $this->app['auth']->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$tokenMarina}")
            ->postJson('/api/v1/justificativas', [
                'ponto_id' => $pontoMarina->id_ponto,
                'tipo' => 'Visita externa',
                'descricao' => 'Atendimento presencial em cliente estratégico.',
            ])->assertStatus(201);

        $this->withHeader('Authorization', "Bearer {$tokenMarina}")
            ->postJson('/api/v1/justificativas', [
                'ponto_id' => $pontoMarina->id_ponto,
                'tipo' => 'Visita externa',
                'descricao' => 'Segunda tentativa de envio para o mesmo ponto.',
            ])->assertStatus(409);
    }

    public function test_ajuste_aceita_hora_curta_e_bloqueia_duplicidade_pendente(): void
    {
        $marina = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $pontoMarina = Ponto::where('id_funcionario', $marina->funcionario->id_funcionario)->firstOrFail();
        $token = $marina->createToken('t1')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/ajustes', [
                'ponto_id' => $pontoMarina->id_ponto,
                'novo_horario' => '08:10',
                'motivo' => 'Instabilidade no aparelho celular ao registrar.',
            ])
            ->assertStatus(201);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/ajustes', [
                'ponto_id' => $pontoMarina->id_ponto,
                'novo_horario' => '08:15',
                'motivo' => 'Segunda solicitação enquanto primeira está pendente.',
            ])
            ->assertStatus(409);
    }
}
