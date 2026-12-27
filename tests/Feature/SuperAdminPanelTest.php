<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\Plan;
use App\Models\User;
use App\Services\SettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SuperAdminPanelTest extends TestCase
{
    use RefreshDatabase;

    public function test_super_admin_can_create_toggle_change_plan_and_enter_exit_tenant(): void
    {
        $this->seed();
        $super = User::where('role', 'super_admin')->firstOrFail();
        $starter = Plan::where('slug', 'starter')->firstOrFail();
        $pro = Plan::where('slug', 'pro')->firstOrFail();

        $this->actingAs($super)->get('/dashboard')->assertRedirect(route('admin.analytics.index'));

        // Create tenant
        $this->actingAs($super)->post('/admin/tenants', [
            'business_name' => 'Alpha Retail',
            'owner_name' => 'Alpha Owner',
            'owner_email' => 'alpha@retail.test',
            'password' => 'secret123',
            'plan_id' => $starter->id,
        ])->assertRedirect();

        $biz = Business::where('name', 'Alpha Retail')->firstOrFail();
        $this->assertDatabaseHas('users', ['email' => 'alpha@retail.test', 'business_id' => $biz->id, 'role' => 'tenant_admin']);

        // Toggle suspend -> activate
        $this->actingAs($super)->post("/admin/tenants/{$biz->id}/toggle")->assertRedirect();
        $this->assertFalse($biz->fresh()->is_active);
        $this->actingAs($super)->post("/admin/tenants/{$biz->id}/toggle")->assertRedirect();
        $this->assertTrue($biz->fresh()->is_active);

        // Change plan
        $this->actingAs($super)->post("/admin/tenants/{$biz->id}/plan", ['plan_id' => $pro->id])->assertRedirect();
        $this->assertSame($pro->id, $biz->fresh()->activeSubscription->plan_id);

        // Enter & exit tenant workspace
        $this->actingAs($super)->post("/admin/tenants/{$biz->id}/enter")->assertRedirect(route('dashboard'));
        $this->assertSame($biz->id, $super->fresh()->business_id);

        $this->actingAs($super->fresh())->post('/admin/tenants/exit')->assertRedirect(route('admin.analytics.index'));
        $this->assertNull($super->fresh()->business_id);
    }

    public function test_super_admin_can_create_and_update_plans_and_platform_settings(): void
    {
        $this->seed();
        $super = User::where('role', 'super_admin')->firstOrFail();

        // Create & update plan
        $this->actingAs($super)->post('/admin/plans', [
            'name' => 'Enterprise',
            'price_bdt' => 15000,
            'monthly_message_limit' => 100000,
            'max_kb_sources' => 1000,
            'max_agents' => 50,
        ])->assertRedirect();

        $plan = Plan::where('name', 'Enterprise')->firstOrFail();

        $this->actingAs($super)->put("/admin/plans/{$plan->id}", [
            'name' => 'Enterprise Plus',
            'price_bdt' => 18000,
            'monthly_message_limit' => 150000,
            'max_kb_sources' => 1200,
            'max_agents' => 60,
            'is_active' => true,
        ])->assertRedirect();

        $this->assertSame(18000, $plan->fresh()->price_bdt);

        // Global Platform Settings + fallback resolution
        $this->actingAs($super)->post('/admin/settings', [
            'platform_name' => 'DhakaBot AI',
            'default_ai_provider' => 'gemini',
            'default_ai_model' => 'gemini-2.5-flash',
            'gemini_key' => 'global-db-gemini-key',
            'allow_registration' => true,
        ])->assertRedirect();

        $demoBiz = Business::where('slug', 'demo-business')->firstOrFail();
        $this->assertSame('global-db-gemini-key', app(SettingsService::class)->resolveApiKey($demoBiz));

        // Analytics renders summary, channel breakdown & alerts
        $this->actingAs($super)->get('/admin/analytics')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Admin/GlobalAnalytics')->has('summary')->has('channelBreakdown')->has('perTenant'));

        // Global Users & System Health pages
        $this->actingAs($super)->get('/admin/users')->assertOk();
        $this->actingAs($super)->get('/admin/system')->assertOk();

        // Tenant admin blocked from admin settings
        $owner = User::where('email', 'owner@demo.test')->firstOrFail();
        $this->actingAs($owner)->get('/admin/settings')->assertForbidden();
    }

    public function test_super_admin_and_tenant_admin_can_impersonate_agents_safely(): void
    {
        $this->seed();
        $super = User::where('role', 'super_admin')->firstOrFail();
        $owner = User::where('email', 'owner@demo.test')->firstOrFail();
        $agent = User::where('email', 'agent@demo.test')->firstOrFail();

        $otherBiz = Business::create(['name' => 'Other Co']);
        $otherAgent = User::factory()->create(['business_id' => $otherBiz->id, 'role' => 'agent']);

        // Super admin impersonates agent & returns
        $this->actingAs($super)->post("/impersonate/{$agent->id}")->assertRedirect(route('dashboard'));
        $this->assertAuthenticatedAs($agent);
        $this->post('/impersonate/stop')->assertRedirect(route('admin.users.index'));
        $this->assertAuthenticatedAs($super);

        // Tenant admin impersonates own agent & returns
        $this->actingAs($owner)->post("/impersonate/{$agent->id}")->assertRedirect(route('dashboard'));
        $this->assertAuthenticatedAs($agent);
        $this->post('/impersonate/stop')->assertRedirect(route('team.index'));
        $this->assertAuthenticatedAs($owner);

        // Tenant admin blocked from other business agent or super admin
        $this->actingAs($owner)->post("/impersonate/{$otherAgent->id}")->assertForbidden();
        $this->actingAs($owner)->post("/impersonate/{$super->id}")->assertForbidden();
    }

    public function test_extended_admin_branding_sliders_users_plans_tenants_and_analytics_export(): void
    {
        $this->seed();
        $super = User::where('role', 'super_admin')->firstOrFail();

        // 1. Branding, logo, favicon & landing sliders
        $this->actingAs($super)->post('/admin/settings', [
            'platform_name' => 'OmniBot Pro',
            'logo_url' => 'https://example.com/logo.png',
            'favicon_url' => 'https://example.com/fav.ico',
            'support_email' => 'help@omnibot.test',
            'footer_text' => '© 2026 OmniBot Pro',
            'default_ai_provider' => 'gemini',
            'default_ai_model' => 'gemini-2.5-flash',
            'sliders' => [
                ['title' => 'Hero Slide 1', 'subtitle' => 'Fast AI', 'cta_text' => 'Try Now', 'cta_url' => '/register', 'is_active' => true],
            ],
            'allow_registration' => true,
            'maintenance_mode' => false,
        ])->assertRedirect();

        $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page->has('sliders', 1));

        // 2. Global Users CRUD + active/inactive login block
        $this->actingAs($super)->post('/admin/users', [
            'name' => 'Managed Agent',
            'email' => 'managed@demo.test',
            'password' => 'secret123',
            'role' => 'agent',
            'is_active' => true,
            'avatar_url' => 'https://example.com/avatar.png',
        ])->assertRedirect();

        $managed = User::where('email', 'managed@demo.test')->firstOrFail();
        $this->actingAs($super)->put("/admin/users/{$managed->id}", [
            'name' => 'Managed Agent Updated',
            'email' => 'managed@demo.test',
            'role' => 'tenant_admin',
            'is_active' => false,
        ])->assertRedirect();

        $this->assertFalse($managed->fresh()->is_active);
        auth()->logout();
        $this->post('/login', ['email' => 'managed@demo.test', 'password' => 'secret123'])->assertSessionHasErrors('email');
        $this->actingAs($super);

        // 3. Plan delete + Tenant update + Analytics range & CSV export
        $unusedPlan = Plan::create([
            'name' => 'Temp Plan',
            'slug' => 'temp-plan',
            'price_bdt' => 999,
            'monthly_message_limit' => 500,
            'max_kb_sources' => 2,
            'max_agents' => 1,
            'is_active' => true,
        ]);
        $this->actingAs($super)->delete("/admin/plans/{$unusedPlan->id}")->assertRedirect();
        $this->assertDatabaseMissing('plans', ['id' => $unusedPlan->id]);

        $demoBiz = Business::where('slug', 'demo-business')->firstOrFail();
        $this->actingAs($super)->put("/admin/tenants/{$demoBiz->id}", [
            'name' => 'Demo Business Pro',
            'is_active' => true,
        ])->assertRedirect();
        $this->assertSame('Demo Business Pro', $demoBiz->fresh()->name);

        $this->actingAs($super)->get('/admin/analytics?range=7d')->assertOk();
        $this->actingAs($super)->get('/admin/analytics/export')->assertOk();

        // 4. Super Powers: Test AI key, clear cache & global broadcast
        \Illuminate\Support\Facades\Http::fake([
            'https://generativelanguage.googleapis.com/*' => \Illuminate\Support\Facades\Http::response([
                'candidates' => [['content' => ['parts' => [['text' => 'OK']]]]],
            ], 200),
        ]);
        $this->actingAs($super)->post('/admin/settings', [
            'platform_name' => 'OmniBot Pro',
            'default_ai_provider' => 'gemini',
            'default_ai_model' => 'gemini-2.5-flash',
            'gemini_key' => 'AIzaFakeValidKeyForTest',
        ])->assertRedirect();

        $this->actingAs($super)->post('/admin/settings/test-ai')->assertSessionHas('status');
        $this->actingAs($super)->post('/admin/settings/clear-cache')->assertSessionHas('status');
        $this->actingAs($super)->post('/admin/broadcast', [
            'title' => 'New Release',
            'body' => 'Check out the new dashboard!',
        ])->assertSessionHas('status');

        $this->assertDatabaseHas('tenant_notifications', [
            'business_id' => $demoBiz->id,
            'type' => 'system_broadcast',
            'title' => 'New Release',
        ]);
    }
}
