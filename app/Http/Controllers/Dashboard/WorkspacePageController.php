<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\ChannelConnection;
use App\Models\Conversation;
use App\Models\KnowledgeSource;
use App\Models\Lead;
use App\Models\Message;
use App\Models\Plan;
use App\Models\UsageLog;
use App\Services\SettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WorkspacePageController extends Controller
{
    public function overview(Request $request, SettingsService $settingsService): Response|RedirectResponse
    {
        $user = $request->user();
        if ($user->role === 'super_admin' && ! $user->business_id) {
            return redirect()->route('admin.analytics.index');
        }

        $range = $request->query('range', 'today');
        $since = match ($range) {
            'today' => now()->startOfDay(),
            '7d' => now()->subDays(7)->startOfDay(),
            '30d' => now()->subDays(30)->startOfDay(),
            default => null,
        };

        $business = $user->business;
        $settings = $business ? $settingsService->forBusiness($business) : null;

        $onboarding = [
            'has_channel' => ChannelConnection::where('is_active', true)->exists() || ! empty($business?->widget_key),
            'has_ai' => ! empty($settings?->system_prompt),
            'has_kb' => KnowledgeSource::exists(),
            'has_chats' => Conversation::exists(),
        ];

        $msgQuery = Message::with('conversation:id,channel,status');
        $convQuery = Conversation::query();
        $leadRangeQuery = Lead::query();

        if ($since) {
            $msgQuery->where('created_at', '>=', $since);
            $convQuery->where('created_at', '>=', $since);
            $leadRangeQuery->where('created_at', '>=', $since);
        }

        $messages = $msgQuery->get(['id', 'conversation_id', 'sender_type', 'created_at']);
        $newConvs = $convQuery->get(['id', 'channel', 'status', 'created_at']);
        $rangeLeads = $leadRangeQuery->get(['id', 'channel', 'status', 'created_at']);

        $receivedMsgs = $messages->where('sender_type', 'user');
        $sentMsgs = $messages->whereIn('sender_type', ['bot', 'agent']);

        $connectedNames = ChannelConnection::where('is_active', true)
            ->get(['channel', 'account_name'])
            ->groupBy('channel')
            ->map(fn ($items) => $items->pluck('account_name')->filter()->implode(', '));

        $channelLabels = [
            'messenger' => 'Facebook Messenger',
            'whatsapp' => 'WhatsApp Business',
            'instagram' => 'Instagram DM',
            'web' => 'Website Widget',
        ];

        $byChannel = [];
        foreach ($channelLabels as $ch => $label) {
            $chMsgs = $messages->filter(fn ($m) => $m->conversation?->channel === $ch);
            $chReceived = $chMsgs->where('sender_type', 'user');
            $chSent = $chMsgs->whereIn('sender_type', ['bot', 'agent']);
            $chNewConvs = $newConvs->where('channel', $ch);

            $byChannel[] = [
                'channel' => $ch,
                'label' => $connectedNames[$ch] ?? $label,
                'platform' => $label,
                'received' => $chReceived->count(),
                'customers' => $chReceived->pluck('conversation_id')->unique()->count(),
                'sent' => $chSent->count(),
                'new_chats' => $chNewConvs->count(),
                'handovers' => Conversation::where('channel', $ch)->where('status', 'human_handover')->count(),
            ];
        }

        $stages = ['new', 'contacted', 'qualified', 'closed'];
        $leadsByStage = collect($stages)->mapWithKeys(fn ($st) => [
            $st => $rangeLeads->where('status', $st)->count(),
        ])->all();

        $leadsBySource = collect(array_keys($channelLabels))->map(fn ($ch) => [
            'channel' => $ch,
            'label' => $channelLabels[$ch],
            'count' => $rangeLeads->where('channel', $ch)->count(),
        ])->values()->all();

        $hourly = [];
        for ($h = 0; $h < 24; $h++) {
            $hourly[$h] = [
                'hour' => sprintf('%02d:00', $h),
                'inbound' => 0,
                'outbound' => 0,
                'leads' => 0,
            ];
        }
        foreach ($messages as $m) {
            $h = (int) $m->created_at?->format('G');
            if ($m->sender_type === 'user') {
                $hourly[$h]['inbound']++;
            } else {
                $hourly[$h]['outbound']++;
            }
        }
        foreach ($rangeLeads as $l) {
            $h = (int) $l->created_at?->format('G');
            $hourly[$h]['leads']++;
        }

        return Inertia::render('Dashboard/OverviewDashboard', [
            'range' => $range,
            'rangeLabel' => $since ? $since->format('M d, g:i A') . ' → ' . now()->format('M d, g:i A') : 'All Time',
            'onboarding' => $onboarding,
            'messaging' => [
                'received' => $receivedMsgs->count(),
                'customers' => $receivedMsgs->pluck('conversation_id')->unique()->count(),
                'sent' => $sentMsgs->count(),
                'handovers' => Conversation::where('status', 'human_handover')->count(),
                'by_channel' => $byChannel,
            ],
            'leadPerformance' => [
                'total' => $rangeLeads->count(),
                'by_stage' => $leadsByStage,
                'by_source' => $leadsBySource,
            ],
            'hourly' => array_values($hourly),
            'stats' => [
                'active_chats' => Conversation::where('status', '!=', 'closed')->count(),
                'leads_total' => Lead::count(),
                'kb_sources' => KnowledgeSource::count(),
                'tokens_month' => (int) UsageLog::where('created_at', '>=', now()->startOfMonth())->sum('total_tokens'),
            ],
        ]);
    }

    public function inbox(): Response
    {
        return Inertia::render('Inbox/LiveInbox');
    }

    public function leads(): Response
    {
        return Inertia::render('Leads/LeadManager');
    }

    public function knowledgeBase(): Response
    {
        return Inertia::render('KnowledgeBase/KbManager');
    }

    public function channels(Request $request): Response
    {
        return Inertia::render('Channels/ChannelSettings', [
            'widgetKey' => $request->user()->business?->widget_key,
        ]);
    }

    public function analytics(): Response
    {
        return Inertia::render('Analytics/UsageAnalytics');
    }

    public function team(): Response
    {
        return Inertia::render('Team/TeamManager');
    }

    public function settings(Request $request, SettingsService $settingsService): Response
    {
        $business = $request->user()->business;
        $settings = $settingsService->forBusiness($business);

        return Inertia::render('Settings/DynamicSettings', [
            'settings' => [
                'ai_provider' => $settings->ai_provider,
                'ai_model' => $settings->ai_model,
                'has_custom_api_key' => ! empty($settings->encrypted_api_key),
                'system_prompt' => $settings->system_prompt,
                'welcome_message' => $settings->welcome_message,
                'fallback_message' => $settings->fallback_message,
                'offline_message' => $settings->offline_message ?? '',
                'widget_title' => $settings->widget_title,
                'widget_color' => $settings->widget_color,
                'bot_avatar_path' => $settings->bot_avatar_path ?? '',
                'quick_replies' => $settings->quick_replies_json ?? [],
                'lead_collection_enabled' => $settings->lead_collection_enabled,
                'notify_sound' => $settings->notify_sound,
                'notify_email' => $settings->notify_email,
            ],
            'widgetKey' => $business?->widget_key,
            'webhookUrl' => url('/api/webhooks/meta'),
        ]);
    }

    public function updateSettings(Request $request, SettingsService $settingsService): RedirectResponse
    {
        $data = $request->validate([
            'ai_provider' => ['required', 'in:gemini,openai'],
            'ai_model' => ['required', 'string', 'max:100'],
            'api_key' => ['nullable', 'string', 'max:500'],
            'system_prompt' => ['nullable', 'string', 'max:5000'],
            'welcome_message' => ['nullable', 'string', 'max:1000'],
            'fallback_message' => ['nullable', 'string', 'max:1000'],
            'offline_message' => ['nullable', 'string', 'max:1000'],
            'widget_title' => ['required', 'string', 'max:100'],
            'widget_color' => ['required', 'string', 'max:20'],
            'bot_avatar_url' => ['nullable', 'string', 'max:500'],
            'bot_avatar_file' => ['nullable', 'image', 'max:2048'],
            'quick_replies' => ['nullable', 'array'],
            'lead_collection_enabled' => ['boolean'],
            'notify_sound' => ['boolean'],
            'notify_email' => ['boolean'],
        ]);

        $settings = $settingsService->forBusiness($request->user()->business);
        $updatePayload = collect($data)->except(['api_key', 'bot_avatar_url', 'bot_avatar_file', 'quick_replies'])->all();

        if (! empty($data['api_key'])) {
            $updatePayload['encrypted_api_key'] = $data['api_key'];
        }
        if ($request->hasFile('bot_avatar_file')) {
            $updatePayload['bot_avatar_path'] = '/storage/' . $request->file('bot_avatar_file')->store('avatars', 'public');
        } elseif (array_key_exists('bot_avatar_url', $data)) {
            $updatePayload['bot_avatar_path'] = $data['bot_avatar_url'] ?: null;
        }
        if (array_key_exists('quick_replies', $data)) {
            $updatePayload['quick_replies_json'] = array_values(array_filter(array_map('trim', $data['quick_replies'] ?? [])));
        }

        $settings->update($updatePayload);

        return back()->with('status', 'Settings saved.');
    }

    public function billing(Request $request): Response
    {
        return Inertia::render('Billing/BillingPage', [
            'plans' => Plan::where('is_active', true)->orderBy('price_bdt')->get(),
        ]);
    }

    public function adminTenants(): Response
    {
        return Inertia::render('Admin/Tenants');
    }

    public function adminPlans(): Response
    {
        return Inertia::render('Admin/Plans', [
            'plans' => Plan::orderBy('price_bdt')->get(),
        ]);
    }

    public function adminAnalytics(): Response
    {
        return Inertia::render('Admin/GlobalAnalytics');
    }
}
