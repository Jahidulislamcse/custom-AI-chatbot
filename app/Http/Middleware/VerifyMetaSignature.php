<?php

namespace App\Http\Middleware;

use App\Models\PlatformSetting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyMetaSignature
{
    public function handle(Request $request, Closure $next): Response
    {
        $appSecret = PlatformSetting::first()?->encrypted_meta_app_secret
            ?: config('services.meta.app_secret');

        if (empty($appSecret)) {
            abort(403, 'Meta App Secret is not configured.');
        }

        $signature = $request->header('X-Hub-Signature-256');
        if (! $signature || ! str_starts_with($signature, 'sha256=')) {
            abort(403, 'Missing Meta signature.');
        }

        $expected = 'sha256=' . hash_hmac('sha256', $request->getContent(), $appSecret);

        if (! hash_equals($expected, $signature)) {
            abort(403, 'Invalid Meta signature.');
        }

        return $next($request);
    }
}
