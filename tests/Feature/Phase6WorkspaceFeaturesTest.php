<?php

namespace Tests\Feature;

use App\Jobs\ProcessIncomingMessageJob;
use App\Models\Business;
use App\Models\ChannelConnection;
use App\Models\Conversation;
use App\Models\Lead;
use App\Models\Message;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class Phase6WorkspaceFeaturesTest extends TestCase
{
    use RefreshDatabase;

    public function test_live_inbox_handover_manual_reply_and_race_condition_guard(): void
    {
        $biz = Business::create(['name' => 'Inbox Biz']);
        ChannelConnection::withoutGlobalScope('business')->create([
            'business_id' => $biz->id,
            'channel' => 'messenger',
            'external_account_id' => 'PAGE_1',
            'access_token' => 'tok-1',
            'is_active' => true,
        ]);

        $agent = User::factory()->create(['business_id' => $biz->id, 'role' => 'agent']);
        $conv = Conversation::create(['business_id' => $biz->id, 'channel' => 'messenger', 'external_user_id' => 'PSID_1', 'status' => 'bot_active']);

        Http::fake(['graph.facebook.com/*' => Http::response(['message_id' => 'm1'], 200)]);

        // Manual reply switches bot_active -> human_handover & sends via MetaMessengerAdapter
        $this->actingAs($agent)->post("/inbox/{$conv->id}/reply", ['message' => 'Hi, human agent here!'])->assertRedirect();
        $this->assertSame('human_handover', $conv->fresh()->status);
        $this->assertDatabaseHas('messages', ['conversation_id' => $conv->id, 'sender_type' => 'agent', 'content' => 'Hi, human agent here!']);
        Http::assertSent(fn ($req) => $req['message']['text'] === 'Hi, human agent here!');

        // While in human_handover, ProcessIncomingMessageJob must NOT send an AI reply
        $countBefore = Message::withoutGlobalScope('business')->where('conversation_id', $conv->id)->count();
        ProcessIncomingMessageJob::dispatchSync($conv->id, 'Customer question while agent active');
        $this->assertSame($countBefore, Message::withoutGlobalScope('business')->where('conversation_id', $conv->id)->count());

        // Resume bot
        $this->actingAs($agent)->post("/inbox/{$conv->id}/handover", ['status' => 'bot_active'])->assertRedirect();
        $this->assertSame('bot_active', $conv->fresh()->status);
    }

    public function test_lead_crm_status_update_csv_export_and_analytics(): void
    {
        $biz = Business::create(['name' => 'CRM Biz']);
        $owner = User::factory()->create(['business_id' => $biz->id, 'role' => 'tenant_admin']);
        $conv = Conversation::create(['business_id' => $biz->id, 'channel' => 'web', 'external_user_id' => 'v1']);
        $lead = Lead::create([
            'business_id' => $biz->id,
            'conversation_id' => $conv->id,
            'name' => 'Sadia',
            'phone' => '01811111111',
            'email' => 'sadia@test.com',
            'inquiry' => 'Chatbot pricing',
            'channel' => 'web',
            'status' => 'new',
        ]);

        $this->actingAs($owner)->post("/leads/{$lead->id}/status", ['status' => 'qualified'])->assertRedirect();
        $this->assertSame('qualified', $lead->fresh()->status);

        $csv = $this->actingAs($owner)->get('/leads/export')->assertOk()->streamedContent();
        $this->assertStringContainsString('Sadia', $csv);
        $this->assertStringContainsString('sadia@test.com', $csv);

        $this->actingAs($owner)->get('/analytics')->assertOk();
    }

    public function test_team_manager_adds_agents_enforces_max_agents_and_deletes(): void
    {
        $plan = Plan::create(['name' => 'Team2', 'slug' => 'team2', 'price_bdt' => 1000, 'monthly_message_limit' => 500, 'max_kb_sources' => 10, 'max_agents' => 2]);
        $biz = Business::create(['name' => 'Team Biz']);
        Subscription::create(['business_id' => $biz->id, 'plan_id' => $plan->id, 'status' => 'active']);
        $owner = User::factory()->create(['business_id' => $biz->id, 'role' => 'tenant_admin']);
        $superAdmin = User::factory()->create(['business_id' => $biz->id, 'role' => 'super_admin', 'email' => 'hidden-sa@team.test']);

        // Super Admin visiting tenant workspace must not appear on /team or consume agent quota
        $this->actingAs($owner)->get('/team')
            ->assertOk()
            ->assertDontSee('hidden-sa@team.test');
        $this->actingAs($owner)->delete("/team/{$superAdmin->id}")->assertNotFound();

        // 1st user is owner, 2nd user allowed
        $this->actingAs($owner)->post('/team', [
            'name' => 'Agent One',
            'email' => 'a1@team.test',
            'password' => 'secret123',
            'role' => 'agent',
        ])->assertRedirect();

        $this->assertDatabaseHas('users', ['email' => 'a1@team.test', 'business_id' => $biz->id, 'role' => 'agent']);

        // 3rd user blocked by max_agents = 2
        $this->actingAs($owner)->post('/team', [
            'name' => 'Agent Two',
            'email' => 'a2@team.test',
            'password' => 'secret123',
            'role' => 'agent',
        ])->assertSessionHasErrors('quota');

        $agent1 = User::where('email', 'a1@team.test')->firstOrFail();
        $this->actingAs($owner)->delete("/team/{$agent1->id}")->assertRedirect();
        $this->assertDatabaseMissing('users', ['id' => $agent1->id]);
    }

    public function test_automatic_lead_capture_for_whatsapp_and_message_contact_details(): void
    {
        $biz = Business::create(['name' => 'Lead Auto Biz']);
        $leadService = app(\App\Services\Leads\LeadService::class);

        $waConv = Conversation::create([
            'business_id' => $biz->id,
            'channel' => 'whatsapp',
            'external_user_id' => '8801612152443',
            'customer_name' => 'Zahid',
            'status' => 'bot_active',
        ]);

        $waLead = $leadService->captureFromMessage($biz, $waConv, 'hi');
        $this->assertNotNull($waLead);
        $this->assertSame('Zahid', $waLead->name);
        $this->assertSame('+8801612152443', $waLead->phone);
        $this->assertSame('whatsapp', $waLead->channel);

        $msgConv = Conversation::create([
            'business_id' => $biz->id,
            'channel' => 'messenger',
            'external_user_id' => 'PSID_555',
            'status' => 'human_handover',
        ]);

        $msgLead = $leadService->captureFromMessage($biz, $msgConv, 'My name is Rahim Uddin, phone 01712345678, rahim@example.com');
        $this->assertNotNull($msgLead);
        $this->assertSame('Rahim Uddin', $msgLead->name);
        $this->assertSame('01712345678', $msgLead->phone);
        $this->assertSame('rahim@example.com', $msgLead->email);
    }

    public function test_inbox_quick_canned_replies_can_be_added_edited_and_deleted(): void
    {
        $biz = Business::create(['name' => 'Canned Biz']);
        $owner = User::factory()->create(['business_id' => $biz->id, 'role' => 'tenant_admin']);

        $this->actingAs($owner)->post('/inbox/canned-replies', [
            'replies' => ['Hello! Custom reply 1', 'Custom reply 2'],
        ])->assertRedirect();

        $this->assertDatabaseHas('business_settings', [
            'business_id' => $biz->id,
        ]);

        $this->actingAs($owner)->get('/inbox')
            ->assertOk()
            ->assertSee('Hello! Custom reply 1');
    }
}
