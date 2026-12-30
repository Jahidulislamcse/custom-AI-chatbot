<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\BusinessSetting;
use App\Models\Conversation;
use App\Models\KnowledgeSource;
use App\Models\Lead;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\TenantNotification;
use App\Models\UsageLog;
use App\Jobs\IndexKnowledgeSourceJob;
use App\Services\Ai\AiChatService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class Phase4AiEngineTest extends TestCase
{
    use RefreshDatabase;

    private function setupTenant(int $limit = 100, string $provider = 'openai'): array
    {
        $plan = Plan::create([
            'name' => 'AI Test Plan',
            'slug' => 'ai-test-' . uniqid(),
            'price_bdt' => 1500,
            'monthly_message_limit' => $limit,
            'max_kb_sources' => 10,
            'max_agents' => 2,
        ]);

        $business = Business::create(['name' => 'AI Test Biz']);
        Subscription::create(['business_id' => $business->id, 'plan_id' => $plan->id, 'status' => 'active']);

        BusinessSetting::withoutGlobalScope('business')->create([
            'business_id' => $business->id,
            'ai_provider' => $provider,
            'ai_model' => $provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash',
            'encrypted_api_key' => 'test-key-123',
            'fallback_message' => 'Custom fallback: agent coming soon.',
            'lead_collection_enabled' => true,
        ]);

        $conv = Conversation::create([
            'business_id' => $business->id,
            'channel' => 'web',
            'external_user_id' => 'visitor-1',
            'status' => 'bot_active',
        ]);

        return [$business, $conv];
    }

    public function test_ai_uses_rag_upserts_lead_and_logs_usage(): void
    {
        [$business, $conv] = $this->setupTenant(limit: 10, provider: 'openai');

        // Index an FAQ offline first
        $source = KnowledgeSource::create([
            'business_id' => $business->id,
            'type' => 'faq',
            'title' => 'Pricing',
            'content' => 'Q: Price? A: 2500 BDT.',
        ]);
        IndexKnowledgeSourceJob::dispatchSync($source->id);

        Http::fake([
            'api.openai.com/v1/embeddings' => Http::response([
                'data' => [['embedding' => array_fill(0, 64, 0.1)]],
                'usage' => ['total_tokens' => 5],
            ], 200),
            'api.openai.com/v1/chat/completions' => Http::sequence()
                ->push([
                    'choices' => [[
                        'message' => [
                            'content' => 'Got your name! What is your email?',
                            'tool_calls' => [[
                                'function' => [
                                    'name' => 'save_lead',
                                    'arguments' => json_encode(['name' => 'Karim', 'phone' => '01700000000']),
                                ],
                            ]],
                        ],
                    ]],
                    'usage' => ['prompt_tokens' => 50, 'completion_tokens' => 20, 'total_tokens' => 70],
                ], 200)
                ->push([
                    'choices' => [[
                        'message' => [
                            'content' => 'Thanks Karim, our team will contact you!',
                            'tool_calls' => [[
                                'function' => [
                                    'name' => 'save_lead',
                                    'arguments' => json_encode(['email' => 'karim@test.com', 'inquiry' => 'Chatbot pricing']),
                                ],
                            ]],
                        ],
                    ]],
                    'usage' => ['prompt_tokens' => 60, 'completion_tokens' => 25, 'total_tokens' => 85],
                ], 200),
        ]);

        $aiService = app(AiChatService::class);
        $r1 = $aiService->generateReply($business, $conv, 'My name is Karim, 01700000000');
        $this->assertSame('Got your name! What is your email?', $r1['reply']);

        $r2 = $aiService->generateReply($business, $conv, 'karim@test.com, want chatbot pricing');
        $this->assertSame('Thanks Karim, our team will contact you!', $r2['reply']);

        // Merged into ONE lead row
        $this->assertSame(1, Lead::withoutGlobalScope('business')->where('conversation_id', $conv->id)->count());
        $lead = Lead::withoutGlobalScope('business')->where('conversation_id', $conv->id)->first();
        $this->assertSame('Karim', $lead->name);
        $this->assertSame('01700000000', $lead->phone);
        $this->assertSame('karim@test.com', $lead->email);
        $this->assertSame('Chatbot pricing', $lead->inquiry);

        $this->assertDatabaseHas('tenant_notifications', ['business_id' => $business->id, 'type' => 'new_lead']);
        $this->assertSame(2, UsageLog::withoutGlobalScope('business')->where('business_id', $business->id)->where('operation', 'chat_reply')->count());
    }

    public function test_gemini_handover_tool_and_quota_exhaustion_and_fallback(): void
    {
        [$business, $conv] = $this->setupTenant(limit: 1, provider: 'gemini');

        Http::fake([
            'generativelanguage.googleapis.com/*embedContent*' => Http::response([
                'embedding' => ['values' => array_fill(0, 64, 0.1)],
            ], 200),
            'generativelanguage.googleapis.com/*generateContent*' => Http::sequence()
                ->push([
                    'candidates' => [[
                        'content' => [
                            'parts' => [
                                ['functionCall' => ['name' => 'request_human_handover', 'args' => ['reason' => 'Wants custom enterprise quote']]],
                                ['text' => 'Connecting you to a human agent now.'],
                            ],
                        ],
                    ]],
                    'usageMetadata' => ['promptTokenCount' => 40, 'candidatesTokenCount' => 15, 'totalTokenCount' => 55],
                ], 200)
                ->push([], 500),
        ]);

        $aiService = app(AiChatService::class);

        // 1st call triggers handover (uses 1/1 quota)
        $res1 = $aiService->generateReply($business, $conv, 'Connect me to a human');
        $this->assertTrue($res1['handover']);
        $this->assertSame('human_handover', $conv->fresh()->status);
        $this->assertDatabaseHas('tenant_notifications', ['business_id' => $business->id, 'type' => 'handover']);

        // 2nd call blocked by quota (1/1 used)
        $res2 = $aiService->generateReply($business, $conv, 'Another message');
        $this->assertTrue($res2['blocked_by_quota']);
        $this->assertSame('Custom fallback: agent coming soon.', $res2['reply']);
        $this->assertDatabaseHas('tenant_notifications', ['business_id' => $business->id, 'type' => 'quota_warning']);

        // Increase quota, verify HTTP 500 triggers fallback gracefully
        $business->activeSubscription->plan->update(['monthly_message_limit' => 50]);
        $res3 = $aiService->generateReply($business, $conv, 'Testing 500 error');
        $this->assertFalse($res3['blocked_by_quota']);
        $this->assertSame('Custom fallback: agent coming soon.', $res3['reply']);
    }

    public function test_language_instruction_enforces_bangla_for_banglish_and_bangla_and_english_for_english(): void
    {
        $aiService = app(AiChatService::class);

        $this->assertTrue($aiService->looksLikeBanglish('Delivery charge koto taka?'));
        $this->assertStringContainsString('Detected user language: Banglish', $aiService->languageInstructionFor('Delivery charge koto taka?'));
        $this->assertStringContainsString('reply strictly in Bangla script', $aiService->languageInstructionFor('Apnader office kothay?'));

        $this->assertStringContainsString('Detected user language: Bangla', $aiService->languageInstructionFor('ডেলিভারি চার্জ কত?'));

        $this->assertFalse($aiService->looksLikeBanglish('What is your delivery fee?'));
        $this->assertStringContainsString('Detected user language: English', $aiService->languageInstructionFor('What is your delivery fee?'));
    }
}
