<?php

namespace App\Http\Middleware;

use App\Models\PlatformSetting;
use App\Models\TenantNotification;
use App\Services\Billing\QuotaService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();
        $business = $user?->business;

        $notifications = ['unread_count' => 0, 'items' => []];
        $quota = null;

        if ($user && $business) {
            $notifications['unread_count'] = TenantNotification::whereNull('read_at')->count();
            $notifications['items'] = TenantNotification::latest('id')
                ->limit(8)
                ->get(['id', 'type', 'title', 'body', 'action_url', 'read_at', 'created_at']);

            $sub = $business->activeSubscription()->with('plan')->first();
            if ($sub?->plan) {
                $used = app(QuotaService::class)->monthlyMessagesUsed($business);
                $limit = max(1, $sub->plan->monthly_message_limit);
                $quota = [
                    'plan_name' => $sub->plan->name,
                    'used' => $used,
                    'limit' => $limit,
                    'pct' => min(100, (int) round(($used / $limit) * 100)),
                ];
            }
        }

        $platform = PlatformSetting::first();

        return [
            ...parent::share($request),
            'platform_brand' => [
                'name' => $platform?->platform_name ?? 'ChatBot SaaS',
                'logo_path' => $platform?->logo_path,
                'favicon_path' => $platform?->favicon_path,
                'support_email' => $platform?->support_email,
                'support_phone' => $platform?->support_phone,
                'footer_text' => $platform?->footer_text,
                'maintenance_mode' => (bool) ($platform?->maintenance_mode ?? false),
            ],
            'auth' => [
                'impersonating' => $request->session()->has('impersonator_id'),
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'is_active' => (bool) $user->is_active,
                    'avatar_path' => $user->avatar_path,
                    'business_id' => $user->business_id,
                    'business' => $business ? [
                        'id' => $business->id,
                        'name' => $business->name,
                        'slug' => $business->slug,
                    ] : null,
                ] : null,
            ],
            'notifications' => $notifications,
            'quota' => $quota,
            'flash' => [
                'status' => fn () => $request->session()->get('status'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
