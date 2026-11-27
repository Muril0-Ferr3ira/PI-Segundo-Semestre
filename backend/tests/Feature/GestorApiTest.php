<?php

namespace Tests\Feature;

use App\Models\AjustePonto;
use App\Models\Funcionario;
use App\Models\Justificativa;
use App\Models\Ponto;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GestorApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();
    }

    public function test_funcionario_recebe_403_em_todas_rotas_do_gestor(): void
    {
        $marina = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $token = $marina->createToken('func_token')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")->getJson('/api/v1/gestor/dashboard')->assertStatus(403);
        $this->withHeader('Authorization', "Bearer {$token}")->getJson('/api/v1/gestor/justificativas')->assertStatus(403);
        $this->withHeader('Authorization', "Bearer {$token}")->getJson('/api/v1/gestor/ajustes')->assertStatus(403);
        $this->withHeader('Authorization', "Bearer {$token}")->getJson('/api/v1/gestor/funcionarios')->assertStatus(403);
        $this->withHeader('Authorization', "Bearer {$token}")->postJson('/api/v1/gestor/funcionarios', [])->assertStatus(403);
        $this->withHeader('Authorization', "Bearer {$token}")->getJson('/api/v1/gestor/empresa')->assertStatus(403);
    }

    public function test_admin_acessa_dashboard_gestor_sem_erro(): void
    {
        $admin = User::where('email', 'admin@pontoazul.com.br')->firstOrFail();
        $token = $admin->createToken('admin_token')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/gestor/dashboard')
            ->assertStatus(200)
            ->assertJsonStructure(['resumo', 'departamento', 'empresa']);
    }

    public function test_gestor_decide_justificativa_e_ajuste_recalcula_banco_e_bloqueia_redecisao(): void
    {
        $marina = User::where('email', 'marina@acme.com.br')->firstOrFail();
        $gestor = User::where('email', 'rh@acme.com.br')->firstOrFail();
        $tokenGestor = $gestor->createToken('gestor_token')->plainTextToken;

        $pontoFora = Ponto::create([
            'nsr' => 999,
            'funcionario_id' => $marina->funcionario->id,
            'tipo' => 'fim_intervalo',
            'data_hora' => Carbon::today()->setHour(13)->setMinute(0),
            'registrado_em' => Carbon::today()->setHour(13)->setMinute(0),
            'latitude' => -23.70,
            'longitude' => -46.80,
            'distancia_calculada' => 15000,
            'biometria_validada' => true,
            'score_biometria' => 0.05,
            'status' => 'fora_do_raio',
            'hash_comprovante' => str_repeat('a', 64),
        ]);

        $justificativa = Justificativa::create([
            'funcionario_id' => $marina->funcionario->id,
            'ponto_id' => $pontoFora->id,
            'tipo' => 'Visita externa a cliente',
            'descricao' => 'Reunião externa com cliente corporativo na região sul.',
            'status' => 'pendente',
            'data_envio' => Carbon::now(),
        ]);

        // Aprovação altera ponto para ajustado
        $this->withHeader('Authorization', "Bearer {$tokenGestor}")
            ->patchJson("/api/v1/gestor/justificativas/{$justificativa->id}", [
                'status' => 'aprovada',
                'observacao_gestor' => 'Visita validada com agenda comercial.',
            ])
            ->assertStatus(200)
            ->assertJsonPath('justificativa.status', 'aprovada');

        $this->assertEquals('ajustado', $pontoFora->fresh()->status);

        // Decidir novamente -> 409
        $this->withHeader('Authorization', "Bearer {$tokenGestor}")
            ->patchJson("/api/v1/gestor/justificativas/{$justificativa->id}", [
                'status' => 'rejeitada',
            ])
            ->assertStatus(409);

        // Ajuste de ponto
        $ajuste = AjustePonto::create([
            'ponto_id' => $pontoFora->id,
            'solicitante_id' => $marina->funcionario->id,
            'horario_anterior' => $pontoFora->data_hora,
            'novo_horario' => Carbon::today()->setHour(13)->setMinute(10),
            'motivo' => 'Correção do horário real de retorno.',
            'status' => 'pendente',
            'data_solicitacao' => Carbon::now(),
        ]);

        $this->withHeader('Authorization', "Bearer {$tokenGestor}")
            ->patchJson("/api/v1/gestor/ajustes/{$ajuste->id}", [
                'status' => 'aprovada',
                'observacao_decisao' => 'Homologado.',
            ])
            ->assertStatus(200)
            ->assertJsonPath('ajuste.status', 'aprovada');

        $this->withHeader('Authorization', "Bearer {$tokenGestor}")
            ->patchJson("/api/v1/gestor/ajustes/{$ajuste->id}", [
                'status' => 'rejeitada',
            ])
            ->assertStatus(409);
    }

    public function test_gestor_crud_funcionarios_espelho_e_configuracao_empresa(): void
    {
        $gestor = User::where('email', 'rh@acme.com.br')->firstOrFail();
        $token = $gestor->createToken('gestor_token')->plainTextToken;

        // Criar colaborador
        $createRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/gestor/funcionarios', [
                'name' => 'Ana Beatriz Souza',
                'email' => 'ana.souza@acme.com.br',
                'password' => '123456',
                'cargo' => 'Engenheira de Software',
                'carga_horaria_diaria' => 480,
                'data_admissao' => '2026-11-01',
            ]);

        $createRes->assertStatus(201)
            ->assertJsonPath('funcionario.user.email', 'ana.souza@acme.com.br');

        $funcId = $createRes->json('funcionario.id');

        // Editar / desativar colaborador
        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/gestor/funcionarios/{$funcId}", [
                'cargo' => 'Tech Lead',
                'ativo' => false,
            ])
            ->assertStatus(200)
            ->assertJsonPath('funcionario.cargo', 'Tech Lead')
            ->assertJsonPath('funcionario.user.ativo', false);

        // Espelho do colaborador
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/gestor/funcionarios/{$funcId}/espelho")
            ->assertStatus(200)
            ->assertJsonStructure(['funcionario', 'mes_referencia', 'banco_horas', 'espelho_ponto']);

        // Atualizar empresa / geofencing
        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson('/api/v1/gestor/empresa', [
                'raio_permitido' => 250,
                'local_trabalho' => 'Av. Paulista, 1500 - Bela Vista',
            ])
            ->assertStatus(200)
            ->assertJsonPath('empresa.raio_permitido', 250);

        $this->assertEquals(250, Funcionario::findOrFail($funcId)->empresa->raio_permitido);
    }
}
