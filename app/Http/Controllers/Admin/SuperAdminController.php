<?php

namespace App\Http\Controllers\Admin;

use App\Events\TenantNotificationBroadcasted;
use App\Http\Controllers\Controller;
use App\Models\Business;
use App\Models\BusinessSetting;
use App\Models\Conversation;
use App\Models\KnowledgeSource;
use App\Models\Lead;
use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\Subscription;
use App\Models\TenantNotification;
use App\Models\UsageLog;
use App\Models\User;
use App\Support\SafeBroadcast;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SuperAdminController extends Controller
{
    public function tenants(): Response
    {
        $tenants = Business::with(['activeSubscription.plan'])
            ->withCount([
                'users' => fn ($q) => $q->where('role', '!=', 'super_admin'),
                'leads',
                'conversations',
                'knowledgeSources',
            ])
            ->latest('id')
            ->get()
            ->map(function (Business $b) {
                $monthlyUsed = UsageLog::withoutGlobalScope('business')
                    ->where('business_id', $b->id)
                    ->where('operation', 'chat_reply')
                    ->where('created_at', '>=', now()->startOfMonth())
                    ->count();

                $owner = User::where('business_id', $b->id)
                    ->where('role', 'tenant_admin')
                    ->orderBy('id')
                    ->first(['id', 'name', 'email']);

                return [
                    'id' => $b->id,
                    'name' => $b->name,
                    'slug' => $b->slug,
                    'is_active' => $b->is_active,
                    'plan_id' => $b->activeSubscription?->plan_id,
                    'plan_name' => $b->activeSubscription?->plan?->name ?? 'None',
                    'monthly_limit' => $b->activeSubscription?->plan?->monthly_message_limit ?? 0,
                    'monthly_used' => $monthlyUsed,
                    'owner_id' => $owner?->id,
                    'owner_name' => $owner?->name ?? '',
                    'owner_email' => $owner?->email ?? '',
                    'users_count' => $b->users_count,
                    'leads_count' => $b->leads_count,
                    'conversations_count' => $b->conversations_count,
                    'knowledge_sources_count' => $b->knowledge_sources_count,
                    'created_at' => $b->created_at?->toDateString(),
                ];
            });

        return Inertia::render('Admin/Tenants', [
            'tenants' => $tenants,
            'plans' => Plan::where('is_active', true)->orderBy('price_bdt')->get(['id', 'name', 'price_bdt']),
        ]);
    }

    public function storeTenant(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'business_name' => ['required', 'string', 'max:150'],
            'owner_name' => ['required', 'string', 'max:150'],
            'owner_email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'plan_id' => ['required', 'exists:plans,id'],
        ]);

        $business = Business::create([
            'name' => $data['business_name'],
            'is_active' => true,
        ]);

        BusinessSetting::withoutGlobalScope('business')->create([
            'business_id' => $business->id,
            'ai_provider' => PlatformSetting::current()->default_ai_provider,
            'ai_model' => PlatformSetting::current()->default_ai_model,
            'system_prompt' => "You are a helpful AI assistant for {$business->name}.",
            'welcome_message' => "Hi! Welcome to {$business->name}. How can I help you?",
            'fallback_message' => 'Sorry, I am having trouble right now. A human agent will help you shortly.',
            'widget_title' => $business->name,
            'widget_color' => '#0ea5e9',
        ]);

        Subscription::withoutGlobalScope('business')->create([
            'business_id' => $business->id,
            'plan_id' => $data['plan_id'],
            'status' => 'active',
            'starts_at' => now(),
            'ends_at' => now()->addMonth(),
        ]);

        User::create([
            'business_id' => $business->id,
            'name' => $data['owner_name'],
            'email' => $data['owner_email'],
            'password' => Hash::make($data['password']),
            'role' => 'tenant_admin',
        ]);

        return back()->with('status', 'Tenant business created.');
    }

    public function toggleTenant(int $id): RedirectResponse
    {
        $business = Business::findOrFail($id);
        $business->update(['is_active' => ! $business->is_active]);

        return back()->with('status', 'Tenant status updated.');
    }

    public function updateTenant(Request $request, int $id): RedirectResponse
    {
        $business = Business::findOrFail($id);
        $owner = User::where('business_id', $business->id)
            ->where('role', 'tenant_admin')
            ->orderBy('id')
            ->first();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'is_active' => ['required', 'boolean'],
            'plan_id' => ['nullable', 'exists:plans,id'],
            'owner_name' => ['nullable', 'string', 'max:150'],
            'owner_email' => ['nullable', 'email', 'unique:users,email,' . ($owner?->id ?? 'NULL')],
            'owner_password' => ['nullable', 'string', 'min:6'],
        ]);

        $business->update([
            'name' => $data['name'],
            'is_active' => $data['is_active'],
        ]);

        if ($owner) {
            $ownerUpdates = array_filter([
                'name' => ! empty($data['owner_name']) ? $data['owner_name'] : null,
                'email' => ! empty($data['owner_email']) ? $data['owner_email'] : null,
                'password' => ! empty($data['owner_password']) ? Hash::make($data['owner_password']) : null,
            ], fn ($v) => $v !== null);

            if (! empty($ownerUpdates)) {
                $owner->update($ownerUpdates);
            }
        }

        if (! empty($data['plan_id']) && $business->activeSubscription?->plan_id !== (int) $data['plan_id']) {
            Subscription::withoutGlobalScope('business')
                ->where('business_id', $business->id)
                ->where('status', 'active')
                ->update(['status' => 'canceled']);

            Subscription::withoutGlobalScope('business')->create([
                'business_id' => $business->id,
                'plan_id' => $data['plan_id'],
                'status' => 'active',
                'starts_at' => now(),
                'ends_at' => now()->addMonth(),
            ]);
        }

        return back()->with('status', 'Tenant details updated.');
    }

    public function destroyTenant(int $id): RedirectResponse
    {
        Business::findOrFail($id)->delete();

        return back()->with('status', 'Tenant deleted.');
    }

    public function updateTenantPlan(Request $request, int $id): RedirectResponse
    {
        $data = $request->validate([
            'plan_id' => ['required', 'exists:plans,id'],
        ]);

        $business = Business::findOrFail($id);
        Subscription::withoutGlobalScope('business')
            ->where('business_id', $business->id)
            ->where('status', 'active')
            ->update(['status' => 'canceled']);

        Subscription::withoutGlobalScope('business')->create([
            'business_id' => $business->id,
            'plan_id' => $data['plan_id'],
            'status' => 'active',
            'starts_at' => now(),
            'ends_at' => now()->addMonth(),
        ]);

        return back()->with('status', 'Tenant subscription plan updated.');
    }

    public function enterWorkspace(Request $request, int $id): RedirectResponse
    {
        $business = Business::findOrFail($id);
        $request->user()->update(['business_id' => $business->id]);

        return redirect()->route('dashboard');
    }

    public function exitWorkspace(Request $request): RedirectResponse
    {
        $request->user()->update(['business_id' => null]);

        return redirect()->route('admin.analytics.index');
    }

    public function plans(): Response
    {
        $plans = Plan::withCount(['subscriptions' => fn ($q) => $q->withoutGlobalScope('business')->where('status', 'active')])
            ->orderBy('price_bdt')
            ->get();

        return Inertia::render('Admin/Plans', [
            'plans' => $plans,
        ]);
    }

    public function storePlan(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:255'],
            'price_bdt' => ['required', 'integer', 'min:0'],
            'monthly_message_limit' => ['required', 'integer', 'min:1'],
            'max_kb_sources' => ['required', 'integer', 'min:1'],
            'max_agents' => ['required', 'integer', 'min:1'],
            'max_businesses' => ['nullable', 'integer', 'min:1'],
            'features' => ['nullable', 'array'],
            'is_popular' => ['boolean'],
        ]);

        Plan::create([
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'price_bdt' => $data['price_bdt'],
            'monthly_message_limit' => $data['monthly_message_limit'],
            'max_kb_sources' => $data['max_kb_sources'],
            'max_agents' => $data['max_agents'],
            'max_businesses' => $data['max_businesses'] ?? 2,
            'features_json' => array_values(array_filter(array_map('trim', $data['features'] ?? []))),
            'is_popular' => $data['is_popular'] ?? false,
            'slug' => Str::slug($data['name']) . '-' . Str::random(4),
            'is_active' => true,
        ]);

        return back()->with('status', 'Plan created.');
    }

    public function updatePlan(Request $request, int $id): RedirectResponse
    {
        $plan = Plan::findOrFail($id);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:255'],
            'price_bdt' => ['required', 'integer', 'min:0'],
            'monthly_message_limit' => ['required', 'integer', 'min:1'],
            'max_kb_sources' => ['required', 'integer', 'min:1'],
            'max_agents' => ['required', 'integer', 'min:1'],
            'max_businesses' => ['nullable', 'integer', 'min:1'],
            'features' => ['nullable', 'array'],
            'is_popular' => ['boolean'],
            'is_active' => ['required', 'boolean'],
        ]);

        $plan->update([
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'price_bdt' => $data['price_bdt'],
            'monthly_message_limit' => $data['monthly_message_limit'],
            'max_kb_sources' => $data['max_kb_sources'],
            'max_agents' => $data['max_agents'],
            'max_businesses' => $data['max_businesses'] ?? $plan->max_businesses ?? 2,
            'features_json' => array_values(array_filter(array_map('trim', $data['features'] ?? []))),
            'is_popular' => $data['is_popular'] ?? false,
            'is_active' => $data['is_active'],
        ]);

        return back()->with('status', 'Plan updated.');
    }

    public function destroyPlan(int $id): RedirectResponse
    {
        $plan = Plan::findOrFail($id);
        $activeCount = Subscription::withoutGlobalScope('business')
            ->where('plan_id', $plan->id)
            ->where('status', 'active')
            ->count();

        if ($activeCount > 0) {
            return back()->with('error', "Cannot delete {$plan->name}: {$activeCount} active tenant subscription(s) use this plan.");
        }

        $plan->delete();

        return back()->with('status', 'Plan deleted.');
    }

    public function analytics(Request $request): Response
    {
        $range = $request->query('range', '30d');
        $since = match ($range) {
            '7d' => now()->subDays(7),
            '30d' => now()->subDays(30),
            default => null,
        };

        $activeSubs = Subscription::withoutGlobalScope('business')
            ->where('status', 'active')
            ->with('plan')
            ->get();

        $mrrBdt = $activeSubs->sum(fn ($s) => $s->plan?->price_bdt ?? 0);

        $convQuery = Conversation::withoutGlobalScope('business');
        $leadQuery = Lead::withoutGlobalScope('business');
        $usageQuery = UsageLog::withoutGlobalScope('business');

        if ($since) {
            $convQuery->where('created_at', '>=', $since);
            $leadQuery->where('created_at', '>=', $since);
            $usageQuery->where('created_at', '>=', $since);
        }

        $channelBreakdown = [
            'web' => (clone $convQuery)->where('channel', 'web')->count(),
            'messenger' => (clone $convQuery)->where('channel', 'messenger')->count(),
            'instagram' => (clone $convQuery)->where('channel', 'instagram')->count(),
            'whatsapp' => (clone $convQuery)->where('channel', 'whatsapp')->count(),
        ];

        $planBreakdown = Plan::withCount(['subscriptions' => fn ($q) => $q->withoutGlobalScope('business')->where('status', 'active')])
            ->orderBy('price_bdt')
            ->get(['id', 'name', 'price_bdt'])
            ->map(fn (Plan $p) => [
                'name' => $p->name,
                'price_bdt' => $p->price_bdt,
                'subscribers' => $p->subscriptions_count,
                'mrr' => $p->price_bdt * $p->subscriptions_count,
            ]);

        $daysCount = $range === '7d' ? 7 : 14;
        $dailySeries = collect(range($daysCount - 1, 0))->map(function (int $offset) {
            $date = now()->subDays($offset)->toDateString();
            return [
                'date' => $date,
                'label' => now()->subDays($offset)->format('M d'),
                'conversations' => Conversation::withoutGlobalScope('business')->whereDate('created_at', $date)->count(),
                'tokens' => (int) UsageLog::withoutGlobalScope('business')->whereDate('created_at', $date)->sum('total_tokens'),
            ];
        })->values();

        $recentAlerts = TenantNotification::withoutGlobalScope('business')
            ->with('business:id,name')
            ->latest('id')
            ->limit(8)
            ->get(['id', 'business_id', 'type', 'title', 'created_at']);

        $perTenant = Business::with('activeSubscription.plan')
            ->withCount(['conversations', 'leads'])
            ->get()
            ->map(function (Business $b) use ($since) {
                $tUsage = UsageLog::withoutGlobalScope('business')->where('business_id', $b->id);
                if ($since) {
                    $tUsage->where('created_at', '>=', $since);
                }

                return [
                    'id' => $b->id,
                    'name' => $b->name,
                    'plan_name' => $b->activeSubscription?->plan?->name ?? 'None',
                    'conversations' => $b->conversations_count,
                    'leads' => $b->leads_count,
                    'tokens' => (int) $tUsage->sum('total_tokens'),
                    'cost_usd' => (float) $tUsage->sum('estimated_cost'),
                    'is_active' => $b->is_active,
                ];
            })
            ->sortByDesc('tokens')
            ->values();

        return Inertia::render('Admin/GlobalAnalytics', [
            'range' => $range,
            'summary' => [
                'total_tenants' => Business::count(),
                'active_tenants' => Business::where('is_active', true)->count(),
                'mrr_bdt' => $mrrBdt,
                'total_conversations' => (clone $convQuery)->count(),
                'total_leads' => (clone $leadQuery)->count(),
                'total_tokens' => (int) (clone $usageQuery)->sum('total_tokens'),
                'total_cost_usd' => (float) (clone $usageQuery)->sum('estimated_cost'),
            ],
            'channelBreakdown' => $channelBreakdown,
            'planBreakdown' => $planBreakdown,
            'dailySeries' => $dailySeries,
            'recentAlerts' => $recentAlerts,
            'perTenant' => $perTenant,
        ]);
    }

    public function exportAnalytics(): StreamedResponse
    {
        $rows = Business::with('activeSubscription.plan')
            ->withCount(['conversations', 'leads'])
            ->get();

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Business ID', 'Business Name', 'Plan', 'Status', 'Conversations', 'Leads', 'Total AI Tokens', 'Est Cost USD']);
            foreach ($rows as $b) {
                $tokens = (int) UsageLog::withoutGlobalScope('business')->where('business_id', $b->id)->sum('total_tokens');
                $cost = (float) UsageLog::withoutGlobalScope('business')->where('business_id', $b->id)->sum('estimated_cost');
                fputcsv($out, [
                    $b->id,
                    $b->name,
                    $b->activeSubscription?->plan?->name ?? 'None',
                    $b->is_active ? 'Active' : 'Suspended',
                    $b->conversations_count,
                    $b->leads_count,
                    $tokens,
                    number_format($cost, 4),
                ]);
            }
            fclose($out);
        }, 'saas-global-analytics-' . now()->format('Y-m-d') . '.csv');
    }

    public function users(): Response
    {
        $users = User::with('business:id,name')->latest('id')->get()->map(fn (User $u) => [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'role' => $u->role,
            'is_active' => (bool) $u->is_active,
            'avatar_path' => $u->avatar_path,
            'business_id' => $u->business_id,
            'business_name' => $u->business?->name ?? 'Platform',
            'created_at' => $u->created_at?->toDateString(),
        ]);

        return Inertia::render('Admin/Users', [
            'users' => $users,
            'businesses' => Business::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function storeUser(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'role' => ['required', 'in:super_admin,tenant_admin,agent'],
            'business_id' => ['nullable', 'exists:businesses,id'],
            'is_active' => ['boolean'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'avatar_file' => ['nullable', 'image', 'max:2048'],
        ]);

        $avatarPath = $data['avatar_url'] ?? null;
        if ($request->hasFile('avatar_file')) {
            $avatarPath = '/storage/' . $request->file('avatar_file')->store('avatars', 'public');
        }

        User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'role' => $data['role'],
            'business_id' => $data['role'] === 'super_admin' ? null : ($data['business_id'] ?? null),
            'is_active' => $data['is_active'] ?? true,
            'avatar_path' => $avatarPath,
        ]);

        return back()->with('status', 'User created.');
    }

    public function updateUser(Request $request, int $id): RedirectResponse
    {
        $user = User::findOrFail($id);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'unique:users,email,' . $user->id],
            'role' => ['required', 'in:super_admin,tenant_admin,agent'],
            'business_id' => ['nullable', 'exists:businesses,id'],
            'is_active' => ['required', 'boolean'],
            'password' => ['nullable', 'string', 'min:6'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'avatar_file' => ['nullable', 'image', 'max:2048'],
        ]);

        if ($user->id === $request->user()->id && ! $data['is_active']) {
            return back()->with('error', 'You cannot deactivate your own active session.');
        }

        $payload = [
            'name' => $data['name'],
            'email' => $data['email'],
            'role' => $data['role'],
            'business_id' => $data['role'] === 'super_admin' ? $user->business_id : ($data['business_id'] ?? null),
            'is_active' => $data['is_active'],
        ];

        if (! empty($data['password'])) {
            $payload['password'] = Hash::make($data['password']);
        }
        if ($request->hasFile('avatar_file')) {
            $payload['avatar_path'] = '/storage/' . $request->file('avatar_file')->store('avatars', 'public');
        } elseif (array_key_exists('avatar_url', $data) && $data['avatar_url'] !== null) {
            $payload['avatar_path'] = $data['avatar_url'] ?: null;
        }

        $user->update($payload);

        return back()->with('status', 'User updated.');
    }

    public function toggleUser(Request $request, int $id): RedirectResponse
    {
        $user = User::findOrFail($id);
        if ($user->id === $request->user()->id) {
            return back()->with('error', 'You cannot deactivate your own account.');
        }

        $user->update(['is_active' => ! $user->is_active]);

        return back()->with('status', $user->name . ' is now ' . ($user->is_active ? 'Active' : 'Inactive') . '.');
    }

    public function destroyUser(Request $request, int $id): RedirectResponse
    {
        $user = User::findOrFail($id);
        if ($user->id === $request->user()->id) {
            return back()->with('error', 'You cannot delete your own account.');
        }

        $user->delete();

        return back()->with('status', 'User deleted.');
    }

    public function systemHealth(): Response
    {
        $pendingJobs = DB::table('jobs')->count();
        $failedJobs = DB::table('failed_jobs')->orderByDesc('id')->limit(20)->get(['id', 'queue', 'exception', 'failed_at']);
        $failedKb = KnowledgeSource::withoutGlobalScope('business')
            ->with('business:id,name')
            ->where('status', 'failed')
            ->latest('id')
            ->limit(10)
            ->get(['id', 'business_id', 'title', 'error_message', 'updated_at']);

        return Inertia::render('Admin/SystemHealth', [
            'env' => [
                'php_version' => PHP_VERSION,
                'laravel_version' => app()->version(),
                'db_connection' => config('database.default'),
                'queue_connection' => config('queue.default'),
                'broadcast_connection' => config('broadcasting.default'),
            ],
            'pendingJobs' => $pendingJobs,
            'failedJobs' => $failedJobs,
            'failedKb' => $failedKb,
        ]);
    }

    public function retryFailedJobs(): RedirectResponse
    {
        Artisan::call('queue:retry', ['id' => ['all']]);

        return back()->with('status', 'Queued all failed jobs for retry.');
    }

    public function flushFailedJobs(): RedirectResponse
    {
        Artisan::call('queue:flush');

        return back()->with('status', 'Cleared failed jobs table.');
    }

    public function settings(): Response
    {
        $ps = PlatformSetting::current();

        return Inertia::render('Admin/PlatformSettings', [
            'settings' => [
                'platform_name' => $ps->platform_name,
                'logo_path' => $ps->logo_path ?? '',
                'favicon_path' => $ps->favicon_path ?? '',
                'sliders' => $ps->sliders_json ?? [
                    [
                        'title' => '24/7 Omnichannel AI Chatbot',
                        'subtitle' => 'Automate Website, Facebook Messenger, Instagram DM & WhatsApp replies with your own Knowledge Base.',
                        'cta_text' => 'Start Free Trial',
                        'cta_url' => '/register',
                        'image_url' => '',
                        'is_active' => true,
                    ],
                ],
                'support_email' => $ps->support_email ?? '',
                'support_phone' => $ps->support_phone ?? '',
                'footer_text' => $ps->footer_text ?? '',
                'default_ai_provider' => $ps->default_ai_provider,
                'default_ai_model' => $ps->default_ai_model,
                'has_gemini_key' => ! empty($ps->encrypted_gemini_key),
                'has_openai_key' => ! empty($ps->encrypted_openai_key),
                'meta_app_id' => $ps->meta_app_id ?? '',
                'has_meta_secret' => ! empty($ps->encrypted_meta_app_secret),
                'meta_verify_token' => $ps->meta_verify_token ?? '',
                'allow_registration' => $ps->allow_registration,
                'maintenance_mode' => (bool) $ps->maintenance_mode,
            ],
            'webhookUrl' => url('/api/webhooks/meta'),
            'oauthCallbackUrl' => route('channels.meta.callback'),
            'systemStats' => [
                'active_tenants' => Business::where('is_active', true)->count(),
                'pending_jobs' => DB::table('jobs')->count(),
                'failed_jobs' => DB::table('failed_jobs')->count(),
            ],
        ]);
    }

    public function updateSettings(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'platform_name' => ['required', 'string', 'max:120'],
            'logo_url' => ['nullable', 'string', 'max:500'],
            'logo_file' => ['nullable', 'image', 'max:2048'],
            'favicon_url' => ['nullable', 'string', 'max:500'],
            'favicon_file' => ['nullable', 'file', 'mimes:png,ico,svg,jpg,jpeg,webp', 'max:1024'],
            'sliders' => ['nullable', 'array'],
            'support_email' => ['nullable', 'email', 'max:150'],
            'support_phone' => ['nullable', 'string', 'max:40'],
            'footer_text' => ['nullable', 'string', 'max:255'],
            'default_ai_provider' => ['required', 'in:gemini,openai'],
            'default_ai_model' => ['required', 'string', 'max:100'],
            'gemini_key' => ['nullable', 'string', 'max:500'],
            'openai_key' => ['nullable', 'string', 'max:500'],
            'meta_app_id' => ['nullable', 'string', 'max:100'],
            'meta_app_secret' => ['nullable', 'string', 'max:500'],
            'meta_verify_token' => ['nullable', 'string', 'max:200'],
            'allow_registration' => ['boolean'],
            'maintenance_mode' => ['boolean'],
        ]);

        $ps = PlatformSetting::current();
        $payload = [
            'platform_name' => $data['platform_name'],
            'support_email' => $data['support_email'] ?? null,
            'support_phone' => $data['support_phone'] ?? null,
            'footer_text' => $data['footer_text'] ?? null,
            'default_ai_provider' => $data['default_ai_provider'],
            'default_ai_model' => $data['default_ai_model'],
            'meta_app_id' => $data['meta_app_id'] ?? null,
            'meta_verify_token' => $data['meta_verify_token'] ?? null,
            'allow_registration' => $data['allow_registration'] ?? true,
            'maintenance_mode' => $data['maintenance_mode'] ?? false,
        ];

        if ($request->hasFile('logo_file')) {
            $payload['logo_path'] = '/storage/' . $request->file('logo_file')->store('branding', 'public');
        } elseif (array_key_exists('logo_url', $data)) {
            $payload['logo_path'] = $data['logo_url'] ?: null;
        }

        if ($request->hasFile('favicon_file')) {
            $payload['favicon_path'] = '/storage/' . $request->file('favicon_file')->store('branding', 'public');
        } elseif (array_key_exists('favicon_url', $data)) {
            $payload['favicon_path'] = $data['favicon_url'] ?: null;
        }

        if (array_key_exists('sliders', $data)) {
            $payload['sliders_json'] = collect($data['sliders'] ?? [])
                ->map(fn ($s) => [
                    'title' => (string) ($s['title'] ?? ''),
                    'subtitle' => (string) ($s['subtitle'] ?? ''),
                    'cta_text' => (string) ($s['cta_text'] ?? 'Get Started'),
                    'cta_url' => (string) ($s['cta_url'] ?? '/register'),
                    'image_url' => (string) ($s['image_url'] ?? ''),
                    'is_active' => (bool) ($s['is_active'] ?? true),
                ])
                ->filter(fn ($s) => $s['title'] !== '')
                ->values()
                ->all();
        }

        if (! empty(trim((string) ($data['gemini_key'] ?? '')))) {
            $payload['encrypted_gemini_key'] = trim((string) $data['gemini_key']);
        }
        if (! empty(trim((string) ($data['openai_key'] ?? '')))) {
            $payload['encrypted_openai_key'] = trim((string) $data['openai_key']);
        }
        if (! empty(trim((string) ($data['meta_app_secret'] ?? '')))) {
            $payload['encrypted_meta_app_secret'] = trim((string) $data['meta_app_secret']);
        }

        $ps->update($payload);

        return back()->with('status', 'Global platform settings saved.');
    }

    public function testAiKey(): RedirectResponse
    {
        $ps = PlatformSetting::current();
        $provider = $ps->default_ai_provider ?: 'gemini';
        $model = $ps->default_ai_model ?: ($provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash');

        try {
            if ($provider === 'openai') {
                $key = $ps->encrypted_openai_key ?: config('services.openai.key');
                if (empty($key)) {
                    return back()->with('error', 'No Global OpenAI API Key is saved yet.');
                }
                $res = Http::withToken($key)->timeout(15)->post('https://api.openai.com/v1/chat/completions', [
                    'model' => $model,
                    'messages' => [['role' => 'user', 'content' => 'Reply with OK']],
                    'max_tokens' => 5,
                ]);
                if (! $res->successful()) {
                    return back()->with('error', 'OpenAI key test failed: ' . ($res->json('error.message') ?? $res->status()));
                }

                return back()->with('status', "OpenAI API Key is valid! ({$model} responded cleanly)");
            }

            $key = $ps->encrypted_gemini_key ?: config('services.gemini.key');
            if (empty($key)) {
                return back()->with('error', 'No Global Gemini API Key is saved yet.');
            }
            $res = Http::timeout(15)->post(
                "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key=" . urlencode($key),
                ['contents' => [['role' => 'user', 'parts' => [['text' => 'Reply with OK']]]]]
            );
            if (! $res->successful()) {
                return back()->with('error', 'Gemini key test failed: ' . ($res->json('error.message') ?? $res->status()));
            }

            return back()->with('status', "Gemini API Key is valid! ({$model} responded cleanly)");
        } catch (\Throwable $e) {
            return back()->with('error', 'AI connection test error: ' . $e->getMessage());
        }
    }

    public function clearCache(): RedirectResponse
    {
        Artisan::call('optimize:clear');

        return back()->with('status', 'Cleared config, route, view & application caches.');
    }

    public function broadcastNotification(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'body' => ['required', 'string', 'max:1000'],
        ]);

        $businesses = Business::where('is_active', true)->get(['id']);
        foreach ($businesses as $biz) {
            $notif = TenantNotification::withoutGlobalScope('business')->create([
                'business_id' => $biz->id,
                'type' => 'system_broadcast',
                'title' => $data['title'],
                'body' => $data['body'],
                'action_url' => '/dashboard',
            ]);

            SafeBroadcast::send(new TenantNotificationBroadcasted($notif));
        }

        return back()->with('status', 'Broadcast notification sent to ' . $businesses->count() . ' active business(es).');
    }
}
