<?php

use App\Http\Controllers\Api\AjustePontoController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\GestorController;
use App\Http\Controllers\Api\JustificativaController;
use App\Http\Controllers\Api\PontoController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes - Pontoazul PI (v1)
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    // Rotas Públicas de Autenticação
    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);
    });

    // Rotas Protegidas por Token Sanctum
    Route::middleware('auth:sanctum')->group(function () {

        // Perfil e Sessão
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // Batidas, Comprovante, Espelho e Exportação
        Route::prefix('pontos')->group(function () {
            Route::get('/hoje', [PontoController::class, 'hoje']);
            Route::post('/registrar', [PontoController::class, 'registrar']);
            Route::get('/historico', [PontoController::class, 'historico']);
            Route::get('/espelho', [PontoController::class, 'espelho']);
            Route::get('/exportar', [PontoController::class, 'exportar']);
            Route::get('/{id}/comprovante', [PontoController::class, 'comprovante']);
        });

        // Justificativas do Funcionário
        Route::apiResource('justificativas', JustificativaController::class)->only(['index', 'store']);

        // Solicitações de Ajuste de Horário
        Route::apiResource('ajustes', AjustePontoController::class)->only(['index', 'store']);

        // Módulo de Gestão e RH (RBAC)
        Route::prefix('gestor')->middleware('gestor')->group(function () {
            Route::get('/dashboard', [GestorController::class, 'dashboard']);
            Route::get('/justificativas', [GestorController::class, 'justificativas']);
            Route::patch('/justificativas/{id}', [GestorController::class, 'decidirJustificativa']);
            Route::get('/ajustes', [GestorController::class, 'ajustes']);
            Route::patch('/ajustes/{id}', [GestorController::class, 'decidirAjuste']);
            Route::get('/funcionarios', [GestorController::class, 'funcionarios']);
            Route::post('/funcionarios', [GestorController::class, 'criarFuncionario']);
            Route::patch('/funcionarios/{id}', [GestorController::class, 'atualizarFuncionario']);
            Route::get('/funcionarios/{id}/espelho', [GestorController::class, 'espelhoFuncionario']);
            Route::get('/empresa', [GestorController::class, 'obterEmpresa']);
            Route::patch('/empresa', [GestorController::class, 'atualizarEmpresa']);
        });
    });
});
