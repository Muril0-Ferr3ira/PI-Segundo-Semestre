<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Atualização da tabela users
        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('funcionario')->after('email'); // 'admin', 'gestor', 'funcionario'
            $table->boolean('ativo')->default(true)->after('role');
        });

        // 2. Empresas
        Schema::create('empresas', function (Blueprint $table) {
            $table->id();
            $table->string('nome', 150);
            $table->string('cnpj', 14)->unique();
            $table->string('local_trabalho', 255);
            $table->decimal('latitude', 10, 8);
            $table->decimal('longitude', 11, 8);
            $table->integer('raio_permitido')->default(150); // Metros
            $table->timestamps();
        });

        // 3. Funcionários
        Schema::create('funcionarios', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('empresa_id')->constrained('empresas')->restrictOnDelete();
            $table->string('cargo', 100);
            $table->integer('carga_horaria_diaria')->default(480); // Minutos diários (8h = 480)
            $table->date('data_admissao');
            $table->date('data_desligamento')->nullable();
            $table->timestamps();

            $table->unique('user_id');
        });

        // 4. Gestores
        Schema::create('gestores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('empresa_id')->constrained('empresas')->restrictOnDelete();
            $table->string('departamento', 100);
            $table->timestamps();

            $table->unique('user_id');
        });

        // 5. Pontos Eletrônicos
        Schema::create('pontos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('funcionario_id')->constrained('funcionarios')->cascadeOnDelete();
            $table->enum('tipo', ['entrada', 'inicio_intervalo', 'fim_intervalo', 'saida']);
            $table->dateTime('data_hora');
            $table->timestamp('registrado_em')->useCurrent();
            $table->decimal('latitude', 10, 8);
            $table->decimal('longitude', 11, 8);
            $table->decimal('distancia_calculada', 10, 2)->nullable();
            $table->text('foto_batida_url')->nullable();
            $table->decimal('score_biometria', 5, 4)->nullable();
            $table->boolean('biometria_validada')->default(false);
            $table->enum('status', ['valido', 'fora_do_raio', 'biometria_invalida', 'pendente', 'ajustado'])->default('pendente');
            $table->timestamps();

            $table->index(['funcionario_id', 'data_hora']);
            $table->index('status');
        });

        // 6. Banco de Horas
        Schema::create('banco_horas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('funcionario_id')->constrained('funcionarios')->cascadeOnDelete();
            $table->date('mes_referencia'); // Primeiro dia do mês (Ex: 2026-11-01)
            $table->integer('minutos_trabalhados')->default(0);
            $table->integer('minutos_extras')->default(0);
            $table->integer('minutos_devidos')->default(0);
            $table->integer('saldo_minutos')->default(0);
            $table->boolean('fechado')->default(false);
            $table->timestamps();

            $table->unique(['funcionario_id', 'mes_referencia']);
            $table->index('mes_referencia');
        });

        // 7. Justificativas
        Schema::create('justificativas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('funcionario_id')->constrained('funcionarios')->cascadeOnDelete();
            $table->foreignId('ponto_id')->nullable()->constrained('pontos')->nullOnDelete();
            $table->foreignId('gestor_id')->nullable()->constrained('gestores')->nullOnDelete();
            $table->string('tipo', 50);
            $table->text('descricao')->nullable();
            $table->string('anexo', 255)->nullable();
            $table->enum('status', ['pendente', 'aprovada', 'rejeitada'])->default('pendente');
            $table->timestamp('data_envio')->useCurrent();
            $table->timestamp('decidido_em')->nullable();
            $table->text('observacao_gestor')->nullable();
            $table->timestamps();

            $table->index('status');
            $table->index('funcionario_id');
        });

        // 8. Ajustes de Ponto
        Schema::create('ajuste_pontos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ponto_id')->constrained('pontos')->cascadeOnDelete();
            $table->foreignId('solicitante_id')->constrained('funcionarios')->cascadeOnDelete();
            $table->foreignId('gestor_id')->nullable()->constrained('gestores')->nullOnDelete();
            $table->dateTime('horario_anterior');
            $table->dateTime('novo_horario');
            $table->string('motivo', 255);
            $table->enum('status', ['pendente', 'aprovada', 'rejeitada'])->default('pendente');
            $table->timestamp('data_solicitacao')->useCurrent();
            $table->timestamp('decidido_em')->nullable();
            $table->string('observacao_decisao', 255)->nullable();
            $table->timestamps();

            $table->index('status');
            $table->index('solicitante_id');
        });

        // 9. Biometria Facial de Referência
        Schema::create('biometria_faciais', function (Blueprint $table) {
            $table->id();
            $table->foreignId('funcionario_id')->constrained('funcionarios')->cascadeOnDelete();
            $table->text('foto_referencia_url');
            $table->json('face_descriptor');
            $table->string('modelo_ia', 50)->default('face-api.js');
            $table->boolean('ativo')->default(true);
            $table->timestamps();

            $table->unique('funcionario_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('biometria_faciais');
        Schema::dropIfExists('ajuste_pontos');
        Schema::dropIfExists('justificativas');
        Schema::dropIfExists('banco_horas');
        Schema::dropIfExists('pontos');
        Schema::dropIfExists('gestores');
        Schema::dropIfExists('funcionarios');
        Schema::dropIfExists('empresas');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['role', 'ativo']);
        });
    }
};
