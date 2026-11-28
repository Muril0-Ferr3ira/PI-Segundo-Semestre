<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('empresa')) {
            Schema::create('empresa', function (Blueprint $table) {
                $table->id('id_empresa');
                $table->string('nome', 150);
                $table->string('cnpj', 14)->unique();
                $table->string('local_trabalho', 255);
                $table->decimal('latitude', 10, 8);
                $table->decimal('longitude', 11, 8);
                $table->integer('raio_permitido')->default(150);
            });
        }

        if (!Schema::hasTable('funcionario')) {
            Schema::create('funcionario', function (Blueprint $table) {
                $table->id('id_funcionario');
                $table->unsignedBigInteger('id_usuario')->unique();
                $table->unsignedBigInteger('id_empresa');
                $table->string('cargo', 100);
                $table->integer('carga_horaria_diaria')->default(480);
                $table->date('data_admissao');
                $table->date('data_desligamento')->nullable();

                $table->foreign('id_usuario')->references('id_usuario')->on('usuario')->restrictOnDelete();
                $table->foreign('id_empresa')->references('id_empresa')->on('empresa')->restrictOnDelete();
            });
        }

        if (!Schema::hasTable('gestor')) {
            Schema::create('gestor', function (Blueprint $table) {
                $table->id('id_gestor');
                $table->unsignedBigInteger('id_usuario')->unique();
                $table->unsignedBigInteger('id_empresa');
                $table->string('departamento', 100);

                $table->foreign('id_usuario')->references('id_usuario')->on('usuario')->cascadeOnDelete();
                $table->foreign('id_empresa')->references('id_empresa')->on('empresa')->restrictOnDelete();
            });
        }

        if (!Schema::hasTable('ponto')) {
            Schema::create('ponto', function (Blueprint $table) {
                $table->id('id_ponto');
                $table->unsignedBigInteger('nsr')->nullable()->unique();
                $table->unsignedBigInteger('id_funcionario');
                $table->enum('tipo', ['entrada', 'inicio_intervalo', 'fim_intervalo', 'saida']);
                $table->dateTime('data_hora');
                $table->timestamp('registrado_em')->useCurrent();
                $table->decimal('latitude', 10, 8);
                $table->decimal('longitude', 11, 8);
                $table->decimal('distancia_calculada', 10, 2)->nullable();
                $table->string('foto_batida_url', 500)->nullable();
                $table->decimal('score_biometria', 5, 4)->nullable();
                $table->boolean('biometria_validada')->default(false);
                $table->enum('status', ['valido', 'fora_do_raio', 'biometria_invalida', 'pendente', 'ajustado'])->default('pendente');
                $table->string('hash_comprovante', 64)->nullable();

                $table->foreign('id_funcionario')->references('id_funcionario')->on('funcionario')->restrictOnDelete();
                $table->index(['id_funcionario', 'data_hora']);
                $table->index('status');
            });
        }

        if (!Schema::hasTable('banco_horas')) {
            Schema::create('banco_horas', function (Blueprint $table) {
                $table->id('id_banco_horas');
                $table->unsignedBigInteger('id_funcionario');
                $table->date('mes_referencia');
                $table->integer('minutos_trabalhados')->default(0);
                $table->integer('minutos_extras')->default(0);
                $table->integer('minutos_devidos')->default(0);
                $table->integer('saldo_minutos')->default(0);
                $table->boolean('fechado')->default(false);

                $table->foreign('id_funcionario')->references('id_funcionario')->on('funcionario')->cascadeOnDelete();
                $table->unique(['id_funcionario', 'mes_referencia']);
                $table->index('mes_referencia');
            });
        }

        if (!Schema::hasTable('justificativa')) {
            Schema::create('justificativa', function (Blueprint $table) {
                $table->id('id_justificativa');
                $table->unsignedBigInteger('id_funcionario');
                $table->unsignedBigInteger('id_ponto')->nullable()->unique();
                $table->unsignedBigInteger('id_gestor')->nullable();
                $table->string('tipo', 50);
                $table->text('descricao')->nullable();
                $table->string('anexo', 255)->nullable();
                $table->enum('status', ['pendente', 'aprovada', 'rejeitada'])->default('pendente');
                $table->timestamp('data_envio')->useCurrent();
                $table->timestamp('decidido_em')->nullable();
                $table->text('observacao_gestor')->nullable();

                $table->foreign('id_funcionario')->references('id_funcionario')->on('funcionario')->cascadeOnDelete();
                $table->foreign('id_ponto')->references('id_ponto')->on('ponto')->restrictOnDelete();
                $table->foreign('id_gestor')->references('id_gestor')->on('gestor')->nullOnDelete();
                $table->index('status');
                $table->index('id_funcionario');
            });
        }

        if (!Schema::hasTable('ajuste_ponto')) {
            Schema::create('ajuste_ponto', function (Blueprint $table) {
                $table->id('id_ajustes');
                $table->unsignedBigInteger('id_ponto');
                $table->unsignedBigInteger('id_solicitante');
                $table->unsignedBigInteger('id_gestor')->nullable();
                $table->dateTime('horario_anterior');
                $table->dateTime('novo_horario');
                $table->string('motivo', 255);
                $table->enum('status', ['pendente', 'aprovada', 'rejeitada'])->default('pendente');
                $table->timestamp('data_solicitacao')->useCurrent();
                $table->timestamp('decidido_em')->nullable();
                $table->string('observacao_decisao', 255)->nullable();

                $table->foreign('id_ponto')->references('id_ponto')->on('ponto')->cascadeOnDelete();
                $table->foreign('id_solicitante')->references('id_funcionario')->on('funcionario')->cascadeOnDelete();
                $table->foreign('id_gestor')->references('id_gestor')->on('gestor')->nullOnDelete();
                $table->index('status');
                $table->index('id_solicitante');
            });
        }

        if (!Schema::hasTable('biometria_facial')) {
            Schema::create('biometria_facial', function (Blueprint $table) {
                $table->id('id_biometria');
                $table->unsignedBigInteger('id_funcionario')->unique();
                $table->string('foto_referencia_url', 500);
                $table->json('face_descriptor');
                $table->string('modelo_ia', 50)->default('face-api.js');
                $table->boolean('ativo')->default(true);
                $table->timestamp('cadastrado_em')->useCurrent();
                $table->timestamp('atualizado_em')->useCurrent();

                $table->foreign('id_funcionario')->references('id_funcionario')->on('funcionario')->cascadeOnDelete();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('biometria_facial');
        Schema::dropIfExists('ajuste_ponto');
        Schema::dropIfExists('justificativa');
        Schema::dropIfExists('banco_horas');
        Schema::dropIfExists('ponto');
        Schema::dropIfExists('gestor');
        Schema::dropIfExists('funcionario');
        Schema::dropIfExists('empresa');
    }
};
