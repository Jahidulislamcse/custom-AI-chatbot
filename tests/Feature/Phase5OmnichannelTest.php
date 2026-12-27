<?php

namespace Tests\Feature;

use App\Jobs\ProcessIncomingMessageJob;
use App\Models\Business;
use App\Models\ChannelConnection;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class Phase5OmnichannelTest extends TestCase
{
    use RefreshDatabase;

    public function test_widget_session_restore_and_message_dispatch(): void
    {
        $business = Business::create(['name' => 'Widget Biz']);

        $this->postJson("/api/widget/{$business->widget_key}/session", [
            'visitor_id' => 'vis-100',
        ])->assertOk()->assertJsonStructure(['conversation_id', 'widget' => ['title', 'color', 'welcome_message'], 'messages']);

        Queue::fake();

        $this->postJson("/api/widget/{$business->widget_key}/messages", [
            'visitor_id' => 'vis-100',
            'message' => 'Hello from website!',
        ])->assertOk()->assertJson(['ok' => true]);

        Queue::assertPushed(ProcessIncomingMessageJob::class);
        $this->assertDatabaseHas('messages', [
            'business_id' => $business->id,
            'sender_type' => 'user',
            'content' => 'Hello from website!',
        ]);
    }

    public function test_meta_webhook_verification_signature_dedup_echo_and_multi_tenant_routing(): void
    {
        PlatformSetting::create([
            'platform_name' => 'ChatBot SaaS',
            'encrypted_meta_app_secret' => 'super-secret-meta',
            'meta_verify_token' => 'verify-me-123',
        ]);

        // 1. GET hub.challenge verification
        $this->get('/api/webhooks/meta?hub_mode=subscribe&hub_verify_token=verify-me-123&hub_challenge=CHALLENGE_OK')
            ->assertOk()
            ->assertSee('CHALLENGE_OK');

        $this->get('/api/webhooks/meta?hub_mode=subscribe&hub_verify_token=wrong&hub_challenge=NO')
            ->assertForbidden();

        // Setup 2 separate tenants: Messenger on Biz A, Instagram on Biz B
        $bizA = Business::create(['name' => 'Messenger Co']);
        $bizB = Business::create(['name' => 'Instagram Co']);

        ChannelConnection::withoutGlobalScope('business')->create([
            'business_id' => $bizA->id,
            'channel' => 'messenger',
            'external_account_id' => 'PAGE_A',
            'access_token' => 'token-a',
            'is_active' => true,
        ]);

        ChannelConnection::withoutGlobalScope('business')->create([
            'business_id' => $bizB->id,
            'channel' => 'instagram',
            'external_account_id' => 'IG_B',
            'access_token' => 'token-b',
            'is_active' => true,
        ]);

        // 2. Invalid HMAC returns 403
        $payloadA = json_encode([
            'object' => 'page',
            'entry' => [[
                'id' => 'PAGE_A',
                'messaging' => [
                    ['sender' => ['id' => 'PSID_1'], 'message' => ['mid' => 'mid_1', 'text' => 'Hi FB']],
                    ['sender' => ['id' => 'PSID_1'], 'message' => ['mid' => 'mid_echo', 'text' => 'Bot echo', 'is_echo' => true]],
                ],
            ]],
        ]);

        $this->postJson('/api/webhooks/meta', json_decode($payloadA, true), ['X-Hub-Signature-256' => 'sha256=bad'])
            ->assertForbidden();

        // 3. Valid HMAC processes Messenger, ignores echo & duplicate mid
        Queue::fake();
        $sigA = 'sha256=' . hash_hmac('sha256', $payloadA, 'super-secret-meta');

        $this->call('POST', '/api/webhooks/meta', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => $sigA,
        ], $payloadA)->assertOk();

        // Duplicate retry
        $this->call('POST', '/api/webhooks/meta', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => $sigA,
        ], $payloadA)->assertOk();

        $this->assertSame(1, Message::withoutGlobalScope('business')->where('business_id', $bizA->id)->count());
        $this->assertDatabaseHas('messages', ['business_id' => $bizA->id, 'external_message_id' => 'mid_1', 'content' => 'Hi FB']);
        $this->assertDatabaseMissing('messages', ['external_message_id' => 'mid_echo']);

        // 4. Instagram routes to Biz B
        $payloadB = json_encode([
            'object' => 'instagram',
            'entry' => [[
                'id' => 'IG_B',
                'messaging' => [
                    ['sender' => ['id' => 'IGSID_9'], 'message' => ['mid' => 'mid_ig_1', 'text' => 'Hi IG']],
                ],
            ]],
        ]);
        $sigB = 'sha256=' . hash_hmac('sha256', $payloadB, 'super-secret-meta');

        $this->call('POST', '/api/webhooks/meta', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => $sigB,
        ], $payloadB)->assertOk();

        $this->assertDatabaseHas('messages', ['business_id' => $bizB->id, 'external_message_id' => 'mid_ig_1', 'content' => 'Hi IG']);
    }

    public function test_dashboard_channel_connection_crud_and_meta_send_api_job(): void
    {
        $plan = Plan::create(['name' => 'P5', 'slug' => 'p5', 'price_bdt' => 1000, 'monthly_message_limit' => 100, 'max_kb_sources' => 10, 'max_agents' => 2]);
        $biz = Business::create(['name' => 'Channel UI Biz']);
        Subscription::create(['business_id' => $biz->id, 'plan_id' => $plan->id, 'status' => 'active']);
        $owner = User::factory()->create(['business_id' => $biz->id, 'role' => 'tenant_admin']);

        $this->actingAs($owner)->post('/channels', [
            'channel' => 'messenger',
            'external_account_id' => 'PAGE_777',
            'account_name' => 'My FB Page',
            'access_token' => 'fb-token-777',
        ])->assertRedirect();

        $this->assertDatabaseHas('channel_connections', ['business_id' => $biz->id, 'external_account_id' => 'PAGE_777']);

        $conv = Conversation::create(['business_id' => $biz->id, 'channel' => 'messenger', 'external_user_id' => 'PSID_99', 'status' => 'bot_active']);

        Http::fake(['graph.facebook.com/*' => Http::response(['message_id' => 'm_out'], 200)]);

        ProcessIncomingMessageJob::dispatchSync($conv->id, 'Hello');

        Http::assertSent(fn ($req) => str_contains($req->url(), 'graph.facebook.com/v21.0/me/messages') && $req['recipient']['id'] === 'PSID_99');
    }

    public function test_whatsapp_webhook_and_send_api(): void
    {
        PlatformSetting::create([
            'platform_name' => 'ChatBot SaaS',
            'encrypted_meta_app_secret' => 'wa-secret',
            'meta_verify_token' => 'wa-verify',
        ]);

        $biz = Business::create(['name' => 'WA Biz']);
        ChannelConnection::withoutGlobalScope('business')->create([
            'business_id' => $biz->id,
            'channel' => 'whatsapp',
            'external_account_id' => 'WA_PHONE_123',
            'access_token' => 'wa-token-123',
            'is_active' => true,
        ]);

        $payload = json_encode([
            'object' => 'whatsapp_business_account',
            'entry' => [[
                'changes' => [[
                    'value' => [
                        'metadata' => ['phone_number_id' => 'WA_PHONE_123'],
                        'messages' => [[
                            'from' => '8801700000000',
                            'id' => 'wamid.abc123',
                            'type' => 'text',
                            'text' => ['body' => 'Hello on WhatsApp!'],
                        ]],
                    ],
                ]],
            ]],
        ]);

        $sig = 'sha256=' . hash_hmac('sha256', $payload, 'wa-secret');
        Http::fake(['graph.facebook.com/*' => Http::response(['messages' => [['id' => 'wamid.out']]], 200)]);

        $this->call('POST', '/api/webhooks/meta', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => $sig,
        ], $payload)->assertOk();

        $this->assertDatabaseHas('messages', [
            'business_id' => $biz->id,
            'external_message_id' => 'wamid.abc123',
            'content' => 'Hello on WhatsApp!',
        ]);

        Http::assertSent(fn ($req) => str_contains($req->url(), 'graph.facebook.com/v21.0/WA_PHONE_123/messages') && $req['messaging_product'] === 'whatsapp');
    }

    public function test_website_contact_page_submission_creates_inbox_message_and_lead(): void
    {
        $biz = Business::create(['name' => 'Contact Biz']);

        $res = $this->postJson("/api/widget/{$biz->widget_key}/contact", [
            'name' => 'Karim Hasan',
            'email' => 'karim@example.com',
            'phone' => '+8801812345678',
            'subject' => 'Enterprise Demo',
            'message' => 'Please contact me about annual pricing.',
        ])->assertCreated();

        $res->assertJsonPath('ok', true);

        $this->assertDatabaseHas('conversations', [
            'business_id' => $biz->id,
            'channel' => 'web',
            'external_user_id' => 'contact:karim@example.com',
            'customer_name' => 'Karim Hasan',
            'status' => 'human_handover',
        ]);

        $this->assertDatabaseHas('leads', [
            'business_id' => $biz->id,
            'name' => 'Karim Hasan',
            'email' => 'karim@example.com',
            'phone' => '+8801812345678',
            'channel' => 'web',
        ]);

        $this->post("/api/widget/{$biz->widget_key}/contact", [
            'name' => 'Form Redirect User',
            'phone' => '01911223344',
            'message' => 'Submitted from HTML form.',
            'redirect_to' => 'https://example.com/thanks',
        ])->assertRedirect('https://example.com/thanks?submitted=1');
    }
}
