<?php

namespace App\Services\Ai;

use App\Contracts\AiProviderInterface;
use App\Events\TenantNotificationBroadcasted;
use App\Models\Business;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\TenantNotification;
use App\Models\UsageLog;
use App\Services\Billing\QuotaService;
use App\Services\KnowledgeBase\KnowledgeBaseService;
use App\Services\Leads\LeadService;
use App\Services\SettingsService;
use App\Support\SafeBroadcast;
use Illuminate\Support\Facades\Log;
use Throwable;

class AiChatService
{
    public function __construct(
        private readonly AiProviderInterface $ai,
        private readonly KnowledgeBaseService $kbService,
        private readonly SettingsService $settingsService,
        private readonly QuotaService $quotaService,
        private readonly LeadService $leadService,
    ) {
    }

    /**
     * Generate an AI reply for a conversation, executing lead/handover tools and logging usage.
     *
     * @return array{reply: string, handover: bool, blocked_by_quota: bool}
     */
    public function generateReply(Business $business, Conversation $conversation, string $userMessage): array
    {
        $settings = $this->settingsService->forBusiness($business);

        if (! $this->quotaService->canSendAiReply($business)) {
            $this->notifyQuotaWarning($business, 100);

            return [
                'reply' => $settings->fallback_message ?: 'Monthly AI message quota reached. A human agent will assist you shortly.',
                'handover' => false,
                'blocked_by_quota' => true,
            ];
        }

        $chunks = $this->kbService->retrieveContext($business, $userMessage, 4, $conversation->channel_connection_id);
        $contextBlock = collect($chunks)->pluck('chunk_text')->implode("\n---\n");

        $languageRule = $this->languageInstructionFor($userMessage);

        $channelBrandLine = '';
        if ($conversation->channel_connection_id) {
            $channelConn = $conversation->channelConnection()->withoutGlobalScope('business')->with('brand')->first();
            if ($channelConn) {
                $brandLabel = $channelConn->brand?->name ?: ($channelConn->account_name ?: strtoupper($channelConn->channel));
                $channelBrandLine = "\nActive Business / Brand: {$brandLabel} ({$channelConn->channel}). Answer strictly for this business.";
            }
        }

        $systemPrompt = trim(
            ($settings->system_prompt ?: "You are a helpful AI assistant for {$business->name}.")
            . $channelBrandLine
            . "\n\nRules: Answer strictly from the provided Business Knowledge Base. Do not invent prices or policies."
            . "\n{$languageRule}"
            . ($settings->lead_collection_enabled
                ? "\nWhen the user shows interest or asks for a quote/callback, naturally collect their Name, Phone, Email, and Inquiry, and call the save_lead tool."
                : '')
            . "\nIf the user explicitly asks for a human agent or you cannot answer from the knowledge base, call request_human_handover."
            . ($contextBlock !== '' ? "\n\nBusiness Knowledge Base:\n{$contextBlock}" : '')
        );

        $history = Message::withoutGlobalScope('business')
            ->where('conversation_id', $conversation->id)
            ->latest('id')
            ->limit(12)
            ->get()
            ->reverse()
            ->map(fn (Message $m) => [
                'role' => $m->sender_type === 'user' ? 'user' : 'assistant',
                'content' => $m->content,
            ])
            ->values()
            ->all();

        if (empty($history)) {
            $history = [['role' => 'user', 'content' => $userMessage]];
        }

        $tools = $this->toolDefinitions($settings->lead_collection_enabled);

        try {
            $response = $this->ai->chatWithTools($business, $systemPrompt, $history, $tools);
        } catch (Throwable $e) {
            Log::error('AI chat completion failed', [
                'business_id' => $business->id,
                'conversation_id' => $conversation->id,
                'error' => $e->getMessage(),
            ]);

            return [
                'reply' => $settings->fallback_message ?: 'Sorry, I am having trouble connecting right now. A human agent will assist you shortly.',
                'handover' => false,
                'blocked_by_quota' => false,
            ];
        }

        $handoverTriggered = false;
        foreach ($response->toolCalls as $call) {
            if ($call['name'] === 'save_lead' && $settings->lead_collection_enabled) {
                $this->leadService->upsertFromAi($business, $conversation, $call['arguments']);
            } elseif ($call['name'] === 'request_human_handover') {
                $handoverTriggered = true;
                $this->triggerHandover($business, $conversation, (string) ($call['arguments']['reason'] ?? 'Customer requested human assistance.'));
            }
        }

        UsageLog::withoutGlobalScope('business')->create([
            'business_id' => $business->id,
            'conversation_id' => $conversation->id,
            'operation' => 'chat_reply',
            'model' => $response->model ?: $settings->ai_model,
            'prompt_tokens' => $response->promptTokens,
            'completion_tokens' => $response->completionTokens,
            'total_tokens' => $response->totalTokens,
            'estimated_cost' => $this->estimateCost($response->model, $response->promptTokens, $response->completionTokens),
        ]);

        $this->checkEightyPercentQuota($business);

        $reply = $response->replyText;
        if ($reply === '' && $handoverTriggered) {
            $reply = 'I am connecting you with a human support agent now. They will reply shortly.';
        } elseif ($reply === '') {
            $reply = 'Thank you! I have noted your details. How else can I help you today?';
        }

        return [
            'reply' => $reply,
            'handover' => $handoverTriggered,
            'blocked_by_quota' => false,
        ];
    }

    /**
     * Enforce reply language: Bangla -> Bangla, Banglish -> Bangla, English -> English.
     */
    public function languageInstructionFor(string $text): string
    {
        $baseRule = 'Language Rule: If the user writes in Bangla (বাংলা) OR Banglish (Bengali written in English/Latin letters, e.g. "koto taka", "delivery charge koto", "office kothay"), ALWAYS reply in natural, polite Bangla (বাংলা). If the user writes in English, reply in English.';

        if (preg_match('/\p{Bengali}/u', $text)) {
            return $baseRule . ' Detected user language: Bangla (বাংলা) — reply strictly in Bangla (বাংলা).';
        }

        if ($this->looksLikeBanglish($text)) {
            return $baseRule . ' Detected user language: Banglish — understand the Banglish meaning and reply strictly in Bangla script (বাংলা), NOT Banglish and NOT English.';
        }

        return $baseRule . ' Detected user language: English — reply strictly in English.';
    }

    public function looksLikeBanglish(string $text): bool
    {
        $lower = mb_strtolower($text);

        return (bool) preg_match(
            '/\b(koto|kemon|achen|ache|acche|ase|lagbe|chai|kobe|kothay|kothai|taka|dam|daam|korbo|korte|korben|bolen|bolun|bhai|vai|apu|ami|apni|apnar|amar|tumi|tomar|ki|keno|kivabe|kibhabe|hobe|hoy|nai|parbo|parben|den|din|nibo|niben|shomoy|somoy|thakbe|naki|kinto|kintu|ekta|ektu|valo|bhalo|khub|jodi|tahole|tarpor|dhonnobad|assalamu|walaikum|salam|pathaben|lagbo|kinbo|kinte|dorkar|janaben|janan)\b/u',
            $lower
        );
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function toolDefinitions(bool $leadEnabled): array
    {
        $tools = [];

        if ($leadEnabled) {
            $tools[] = [
                'name' => 'save_lead',
                'description' => 'Save or update customer lead details collected during conversation.',
                'parameters' => [
                    'type' => 'object',
                    'properties' => [
                        'name' => ['type' => 'string', 'description' => 'Customer full name'],
                        'phone' => ['type' => 'string', 'description' => 'Customer phone number'],
                        'email' => ['type' => 'string', 'description' => 'Customer email address'],
                        'inquiry' => ['type' => 'string', 'description' => 'Summary of customer inquiry'],
                    ],
                ],
            ];
        }

        $tools[] = [
            'name' => 'request_human_handover',
            'description' => 'Escalate conversation to a human support agent when requested or when the bot cannot answer.',
            'parameters' => [
                'type' => 'object',
                'properties' => [
                    'reason' => ['type' => 'string', 'description' => 'Reason for human handover'],
                ],
                'required' => ['reason'],
            ],
        ];

        return $tools;
    }

    private function triggerHandover(Business $business, Conversation $conversation, string $reason): void
    {
        $conversation->update(['status' => 'human_handover']);

        $notif = TenantNotification::withoutGlobalScope('business')->create([
            'business_id' => $business->id,
            'type' => 'handover',
            'title' => 'Human Handover Requested',
            'body' => "Conversation #{$conversation->id} ({$conversation->channel}): {$reason}",
            'action_url' => '/inbox',
        ]);

        SafeBroadcast::send(new TenantNotificationBroadcasted($notif));
    }

    private function checkEightyPercentQuota(Business $business): void
    {
        $sub = $business->activeSubscription()->with('plan')->first();
        if (! $sub?->plan || $sub->plan->monthly_message_limit <= 0) {
            return;
        }

        $used = $this->quotaService->monthlyMessagesUsed($business);
        $threshold = (int) ceil($sub->plan->monthly_message_limit * 0.8);

        if ($used === $threshold) {
            $this->notifyQuotaWarning($business, 80);
        }
    }

    private function notifyQuotaWarning(Business $business, int $pct): void
    {
        $notif = TenantNotification::withoutGlobalScope('business')->create([
            'business_id' => $business->id,
            'type' => 'quota_warning',
            'title' => "Monthly AI Quota {$pct}% Reached",
            'body' => $pct >= 100
                ? 'Your monthly AI reply limit is exhausted. Upgrade your plan to resume automated replies.'
                : 'You have used 80% of your monthly AI replies.',
            'action_url' => '/billing',
        ]);

        SafeBroadcast::send(new TenantNotificationBroadcasted($notif));
    }

    private function estimateCost(string $model, int $promptTokens, int $completionTokens): float
    {
        // Approximate blended rates per 1M tokens in USD
        $inRate = str_contains($model, 'gpt-4o-mini') ? 0.15 : 0.075;
        $outRate = str_contains($model, 'gpt-4o-mini') ? 0.60 : 0.30;

        return round((($promptTokens * $inRate) + ($completionTokens * $outRate)) / 1_000_000, 6);
    }
}
