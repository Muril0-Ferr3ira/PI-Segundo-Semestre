<?php

namespace Tests\Unit;

use App\Models\Ponto;
use App\Services\BancoHorasService;
use App\Services\BiometriaService;
use App\Services\ComprovanteService;
use App\Services\GeolocationService;
use Carbon\Carbon;
use Tests\TestCase;

class ServicesTest extends TestCase
{
    public function test_geolocation_service_calcula_distancia_e_valida_raio(): void
    {
        $geo = new GeolocationService();

        $distanciaMesmoPonto = $geo->calcularDistancia(-23.55052, -46.633308, -23.55052, -46.633308);
        $this->assertEquals(0.0, $distanciaMesmoPonto);
        $this->assertTrue($geo->estaNoRaio(-23.55052, -46.633308, -23.55052, -46.633308, 150));

        // ~111km por grau de latitude
        $distanciaLonge = $geo->calcularDistancia(-23.55052, -46.633308, -23.70000, -46.80000);
        $this->assertGreaterThan(10000, $distanciaLonge);
        $this->assertFalse($geo->estaNoRaio(-23.55052, -46.633308, -23.70000, -46.80000, 150));
    }

    public function test_biometria_service_valida_vetores_compatibilidade_e_divergencia(): void
    {
        $bio = new BiometriaService();

        $vetorRef = array_fill(0, 16, 0.05);
        $vetorIgual = array_fill(0, 16, 0.05);
        $vetorDivergente = array_fill(0, 16, 0.90);

        $resOk = $bio->validarFace($vetorIgual, $vetorRef);
        $this->assertTrue($resOk['valido']);
        $this->assertEquals(0.0, $resOk['score']);

        $resDivergente = $bio->validarFace($vetorDivergente, $vetorRef);
        $this->assertFalse($resDivergente['valido']);
        $this->assertGreaterThan(0.60, $resDivergente['score']);

        $resIncompativel = $bio->validarFace([0.1, 0.2], $vetorRef);
        $this->assertFalse($resIncompativel['valido']);
        $this->assertNull($resIncompativel['score']);
    }

    public function test_banco_horas_service_ignora_pontos_fora_do_raio_e_calcula_jornada(): void
    {
        $service = new BancoHorasService();
        $dia = Carbon::today();

        $pontos = collect([
            new Ponto(['tipo' => 'entrada', 'data_hora' => $dia->copy()->setHour(8)->setMinute(0), 'status' => 'valido']),
            new Ponto(['tipo' => 'inicio_intervalo', 'data_hora' => $dia->copy()->setHour(12)->setMinute(0), 'status' => 'valido']),
            new Ponto(['tipo' => 'fim_intervalo', 'data_hora' => $dia->copy()->setHour(13)->setMinute(0), 'status' => 'fora_do_raio']),
            new Ponto(['tipo' => 'saida', 'data_hora' => $dia->copy()->setHour(17)->setMinute(0), 'status' => 'valido']),
        ]);

        // Apenas entrada -> inicio_intervalo = 240 minutos (fim_intervalo fora_do_raio é ignorado)
        $this->assertEquals(240, $service->calcularMinutosTrabalhados($pontos));

        $pontosTodosValidos = collect([
            new Ponto(['tipo' => 'entrada', 'data_hora' => $dia->copy()->setHour(8)->setMinute(0), 'status' => 'valido']),
            new Ponto(['tipo' => 'inicio_intervalo', 'data_hora' => $dia->copy()->setHour(12)->setMinute(0), 'status' => 'valido']),
            new Ponto(['tipo' => 'fim_intervalo', 'data_hora' => $dia->copy()->setHour(13)->setMinute(0), 'status' => 'ajustado']),
            new Ponto(['tipo' => 'saida', 'data_hora' => $dia->copy()->setHour(17)->setMinute(15), 'status' => 'valido']),
        ]);

        $this->assertEquals(495, $service->calcularMinutosTrabalhados($pontosTodosValidos));
        $this->assertEquals('+08h 15min', $service->formatarMinutos(495, true));
        $this->assertEquals('-00h 30min', $service->formatarMinutos(-30, true));
    }

    public function test_comprovante_service_gera_hash_sha256_deterministico(): void
    {
        $service = new ComprovanteService();
        $h1 = $service->gerarHashComprovante(1, 10, 'entrada', '2026-11-27T08:00:00-03:00', -23.55052, -46.633308);
        $h2 = $service->gerarHashComprovante(1, 10, 'entrada', '2026-11-27T08:00:00-03:00', -23.55052, -46.633308);
        $h3 = $service->gerarHashComprovante(2, 10, 'entrada', '2026-11-27T08:00:00-03:00', -23.55052, -46.633308);

        $this->assertEquals(64, strlen($h1));
        $this->assertEquals($h1, $h2);
        $this->assertNotEquals($h1, $h3);
    }
}
