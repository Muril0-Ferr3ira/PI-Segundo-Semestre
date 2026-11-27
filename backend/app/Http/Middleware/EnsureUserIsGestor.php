<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsGestor
{
    /**
     * Garante que apenas usuários com perfil gestor ou admin acessem rotas gerenciais.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (!$request->user()?->isGestor()) {
            return response()->json([
                'type' => 'https://api.pontoazul.local/errors/forbidden',
                'title' => 'Acesso negado',
                'status' => 403,
                'detail' => 'Acesso restrito a gestores e RH.',
            ], 403);
        }

        return $next($request);
    }
}
