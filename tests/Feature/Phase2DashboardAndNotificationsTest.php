<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\TenantNotification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Phase2DashboardAndNotificationsTest extends TestCase
{
    use RefreshDatabase;

    public function test_landing_page_renders_with_saas_plans(): void
    {
        $this->seed();

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->has('plans', 3)
                ->where('plans.0.name', 'Starter')
            );
    }

    public function test_role_based_route_guards_protect_settings_billing_and_super_admin(): void
    {
        $business = Business::create(['name' => 'Guard Biz']);
        $agent = User::factory()->create(['business_id' => $business->id, 'role' => 'agent']);
        $owner = User::factory()->create(['business_id' => $business->id, 'role' => 'tenant_admin']);
        $super = User::factory()->create(['business_id' => null, 'role' => 'super_admin']);

        // Agent can access workspace pages, blocked from admin/superadmin
        $this->actingAs($agent)->get('/dashboard')->assertOk();
        $this->actingAs($agent)->get('/inbox')->assertOk();
        $this->actingAs($agent)->get('/leads')->assertOk();
        $this->actingAs($agent)->get('/knowledge-base')->assertOk();
        $this->actingAs($agent)->get('/channels')->assertOk();
        $this->actingAs($agent)->get('/analytics')->assertOk();
        $this->actingAs($agent)->get('/settings')->assertForbidden();
        $this->actingAs($agent)->get('/team')->assertForbidden();
        $this->actingAs($agent)->get('/billing')->assertForbidden();
        $this->actingAs($agent)->get('/admin/tenants')->assertForbidden();

        // Tenant admin can access & update dynamic settings, blocked from superadmin & AI engine overrides
        $this->actingAs($owner)->get('/settings')->assertOk();
        $this->actingAs($owner)->post('/settings', [
            'ai_provider' => 'openai',
            'ai_model' => 'gpt-4o-mini',
            'system_prompt' => 'Be concise and polite.',
            'widget_title' => 'Acme Help',
            'widget_color' => '#22c55e',
            'lead_collection_enabled' => true,
            'notify_sound' => false,
            'notify_email' => true,
        ])->assertRedirect();

        $this->assertDatabaseHas('business_settings', [
            'business_id' => $business->id,
            'ai_provider' => 'gemini',
            'system_prompt' => 'Be concise and polite.',
            'widget_title' => 'Acme Help',
        ]);

        $this->actingAs($owner)->get('/admin/tenants')->assertForbidden();

        // Super admin can access SaaS admin pages
        $this->actingAs($super)->get('/admin/tenants')->assertOk();
        $this->actingAs($super)->get('/admin/plans')->assertOk();
        $this->actingAs($super)->get('/admin/analytics')->assertOk();
    }

    public function test_notification_controller_marks_read_and_isolates_by_business(): void
    {
        $bizA = Business::create(['name' => 'Biz A']);
        $bizB = Business::create(['name' => 'Biz B']);

        $userA = User::factory()->create(['business_id' => $bizA->id, 'role' => 'tenant_admin']);

        $notifA = TenantNotification::create(['business_id' => $bizA->id, 'type' => 'handover', 'title' => 'Handover A']);
        $notifB = TenantNotification::create(['business_id' => $bizB->id, 'type' => 'new_lead', 'title' => 'Lead B']);

        // Cannot mark Tenant B notification
        $this->actingAs($userA)->postJson("/notifications/{$notifB->id}/read")->assertNotFound();

        // Can mark Tenant A notification
        $this->actingAs($userA)->postJson("/notifications/{$notifA->id}/read")->assertOk();
        $this->assertNotNull($notifA->fresh()->read_at);

        // Mark all read
        $notifA2 = TenantNotification::create(['business_id' => $bizA->id, 'type' => 'new_lead', 'title' => 'Lead A2']);
        $this->actingAs($userA)->postJson('/notifications/read-all')->assertOk();
        $this->assertNotNull($notifA2->fresh()->read_at);
        $this->assertNull($notifB->fresh()->read_at);
    }
}
