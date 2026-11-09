<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Autentica o usuário e gera o token Bearer via Laravel Sanctum.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::with(['funcionario.empresa', 'gestor.empresa'])
            ->where('email', $validated['email'])
            ->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/unauthorized',
                'title' => 'Credenciais inválidas',
                'status' => 401,
                'detail' => 'E-mail ou senha incorretos.',
            ], 401);
        }

        if (!$user->ativo) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/forbidden',
                'title' => 'Conta inativa',
                'status' => 403,
                'detail' => 'Usuário desativado pelo administrador.',
            ], 403);
        }

        // Revoga tokens antigos e gera novo token
        $user->tokens()->delete();
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Autenticação realizada com sucesso',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'nome' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'funcionario' => $user->funcionario,
                'gestor' => $user->gestor,
                'empresa' => $user->funcionario?->empresa ?? $user->gestor?->empresa,
            ],
        ], 200);
    }

    /**
     * Retorna os dados do usuário autenticado no token atual.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load(['funcionario.empresa', 'gestor.empresa']);

        return response()->json([
            'user' => [
                'id' => $user->id,
                'nome' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'funcionario' => $user->funcionario,
                'gestor' => $user->gestor,
                'empresa' => $user->funcionario?->empresa ?? $user->gestor?->empresa,
            ],
        ], 200);
    }

    /**
     * Revoga o token ativo e encerra a sessão.
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout realizado com sucesso',
        ], 200);
    }
}
