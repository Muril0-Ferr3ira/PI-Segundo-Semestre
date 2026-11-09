<?php

namespace Tests\Feature;

use App\Models\Empresa;
use App\Models\Funcionario;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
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

        $response->assertStatus(401);
    }

    public function test_funcionario_consegue_consultar_jornada_de_hoje(): void
    {
        $user = User::where('email', 'marina@acme.com.br')->first();
        $token = $user->createToken('test_token')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/pontos/hoje');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'funcionario' => ['id', 'nome', 'cargo'],
                'empresa' => ['nome', 'latitude', 'longitude', 'raio_permitido'],
                'jornada' => ['completa', 'proxima_etapa', 'total_minutos_hoje', 'timeline'],
            ]);
    }

    public function test_funcionario_registra_ponto_no_raio_com_sucesso(): void
    {
        $user = User::where('email', 'marina@acme.com.br')->first();
        $token = $user->createToken('test_token')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/pontos/registrar', [
                'latitude' => -23.55052000,
                'longitude' => -46.63330800,
                'foto_base64' => 'base64simulada',
                'face_descriptor' => array_fill(0, 16, 0.05),
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'valido')
            ->assertJsonPath('dentro_do_raio', true);
    }

    public function test_funcionario_registra_ponto_fora_do_raio_recebe_status_alerta(): void
    {
        $user = User::where('email', 'marina@acme.com.br')->first();
        $token = $user->createToken('test_token')->plainTextToken;

        // Posição a ~20km de distância
        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/pontos/registrar', [
                'latitude' => -23.70000000,
                'longitude' => -46.80000000,
            ]);

        $response->assertStatus(422)
            ->assertJsonPath('status', 'fora_do_raio')
            ->assertJsonPath('dentro_do_raio', false);
    }
}
