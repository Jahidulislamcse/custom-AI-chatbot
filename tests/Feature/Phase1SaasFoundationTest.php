<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\Conversation;
use App\Models\KnowledgeSource;
use App\Models\Lead;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\UsageLog;
use App\Models\User;
use App\Services\Billing\QuotaService;
use App\Services\SettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class Phase1SaasFoundationTest extends TestCase
{
    use RefreshDatabase;

    public function test_saas_seeder_populates_plans_super_admin_and_demo_tenant(): void
    {
        $this->seed();

        $this->assertDatabaseHas('plans', ['slug' => 'starter']);
        $this->assertDatabaseHas('plans', ['slug' => 'pro']);
        $this->assertDatabaseHas('plans', ['slug' => 'agency']);
        $this->assertDatabaseHas('users', ['email' => 'superadmin@chatbot.test', 'role' => 'super_admin']);
        $this->assertDatabaseHas('businesses', ['slug' => 'demo-business']);
    }

    public function test_cross_tenant_isolation_prevents_tenant_a_from_reading_tenant_b_data(): void
    {
        $businessA = Business::create(['name' => 'Tenant A']);
        $businessB = Business::create(['name' => 'Tenant B']);

        $userA = User::factory()->create(['business_id' => $businessA->id, 'role' => 'tenant_admin']);

        $convA = Conversation::create(['business_id' => $businessA->id, 'channel' => 'web', 'external_user_id' => 'u-a']);
        $convB = Conversation::create(['business_id' => $businessB->id, 'channel' => 'web', 'external_user_id' => 'u-b']);

        Lead::create(['business_id' => $businessA->id, 'conversation_id' => $convA->id, 'name' => 'Lead A', 'channel' => 'web']);
        Lead::create(['business_id' => $businessB->id, 'conversation_id' => $convB->id, 'name' => 'Lead B', 'channel' => 'web']);

        $this->actingAs($userA);

        $visibleLeads = Lead::pluck('name')->all();
        $this->assertSame(['Lead A'], $visibleLeads);
    }

    public function test_settings_service_encrypts_tenant_api_key_and_falls_back_to_global(): void
    {
        config(['services.gemini.key' => 'global-gemini-key']);

        $business = Business::create(['name' => 'Acme Co']);
        $service = app(SettingsService::class);

        $settings = $service->forBusiness($business);
        $this->assertSame('global-gemini-key', $service->resolveApiKey($business));

        $settings->update(['encrypted_api_key' => 'tenant-secret-key']);
        $this->assertSame('tenant-secret-key', $service->resolveApiKey($business->fresh()));

        $rawDbValue = \Illuminate\Support\Facades\DB::table('business_settings')
            ->where('id', $settings->id)
            ->value('encrypted_api_key');

        $this->assertNotSame('tenant-secret-key', $rawDbValue);
    }

    public function test_quota_service_enforces_message_kb_and_agent_limits(): void
    {
        $plan = Plan::create([
            'name' => 'Micro',
            'slug' => 'micro',
            'price_bdt' => 500,
            'monthly_message_limit' => 2,
            'max_kb_sources' => 1,
            'max_agents' => 1,
        ]);

        $business = Business::create(['name' => 'Quota Biz']);
        Subscription::create(['business_id' => $business->id, 'plan_id' => $plan->id, 'status' => 'active']);

        $quota = app(QuotaService::class);
        $this->assertTrue($quota->canSendAiReply($business));
        $this->assertTrue($quota->canAddKnowledgeSource($business));
        $this->assertTrue($quota->canAddAgent($business));

        UsageLog::create(['business_id' => $business->id, 'operation' => 'chat_reply', 'model' => 'gemini-2.5-flash', 'total_tokens' => 10]);
        UsageLog::create(['business_id' => $business->id, 'operation' => 'chat_reply', 'model' => 'gemini-2.5-flash', 'total_tokens' => 10]);
        $this->assertFalse($quota->canSendAiReply($business));

        KnowledgeSource::create(['business_id' => $business->id, 'type' => 'faq', 'title' => 'FAQ 1', 'content' => 'Q: Hi A: Hello']);
        $this->assertFalse($quota->canAddKnowledgeSource($business));

        User::factory()->create(['business_id' => $business->id, 'role' => 'agent']);
        $this->assertFalse($quota->canAddAgent($business));
    }

    public function test_role_and_tenant_middleware_enforce_access(): void
    {
        Route::middleware(['web', 'auth', 'tenant', 'role:tenant_admin'])->get('/_test/admin-only', fn () => 'ok');

        $business = Business::create(['name' => 'Test Biz']);
        $agent = User::factory()->create(['business_id' => $business->id, 'role' => 'agent']);
        $owner = User::factory()->create(['business_id' => $business->id, 'role' => 'tenant_admin']);

        $this->actingAs($agent)->get('/_test/admin-only')->assertForbidden();
        $this->actingAs($owner)->get('/_test/admin-only')->assertOk();
    }
}
