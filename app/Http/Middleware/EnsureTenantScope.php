<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantScope
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            abort(401);
        }

        if ($user->role !== 'super_admin' && (! $user->business_id || ! $user->business?->is_active)) {
            abort(403, 'No active business workspace assigned.');
        }

        return $next($request);
    }
}
