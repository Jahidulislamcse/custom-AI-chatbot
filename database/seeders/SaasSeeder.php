<?php

namespace Database\Seeders;

use App\Models\Business;
use App\Models\BusinessSetting;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SaasSeeder extends Seeder
{
    public function run(): void
    {
        $starter = Plan::firstOrCreate(
            ['slug' => 'starter'],
            [
                'name' => 'Starter',
                'price_bdt' => 1500,
                'monthly_message_limit' => 1000,
                'max_kb_sources' => 15,
                'max_agents' => 2,
                'is_active' => true,
            ]
        );

        Plan::firstOrCreate(
            ['slug' => 'pro'],
            [
                'name' => 'Pro Business',
                'price_bdt' => 3500,
                'monthly_message_limit' => 5000,
                'max_kb_sources' => 100,
                'max_agents' => 5,
                'is_active' => true,
            ]
        );

        Plan::firstOrCreate(
            ['slug' => 'agency'],
            [
                'name' => 'Agency Scale',
                'price_bdt' => 8000,
                'monthly_message_limit' => 25000,
                'max_kb_sources' => 500,
                'max_agents' => 20,
                'is_active' => true,
            ]
        );

        // Platform Super Admin
        User::firstOrCreate(
            ['email' => 'superadmin@chatbot.test'],
            [
                'business_id' => null,
                'name' => 'Platform Super Admin',
                'password' => Hash::make('password'),
                'role' => 'super_admin',
            ]
        );

        // Demo Tenant Business
        $demoBusiness = Business::firstOrCreate(
            ['slug' => 'demo-business'],
            [
                'name' => 'Demo Business Ltd',
                'is_active' => true,
            ]
        );

        BusinessSetting::withoutGlobalScope('business')->firstOrCreate(
            ['business_id' => $demoBusiness->id],
            [
                'ai_provider' => 'gemini',
                'ai_model' => 'gemini-3.5-flash-lite',
                'system_prompt' => 'You are a helpful AI assistant for Demo Business Ltd.',
                'welcome_message' => 'Hello! Welcome to Demo Business Ltd. How can I help you?',
                'fallback_message' => 'Sorry, I could not process that right now. Connecting you to a human agent.',
                'widget_title' => 'Demo Support',
                'widget_color' => '#0ea5e9',
            ]
        );

        Subscription::withoutGlobalScope('business')->firstOrCreate(
            ['business_id' => $demoBusiness->id, 'plan_id' => $starter->id],
            [
                'status' => 'active',
                'starts_at' => now(),
                'ends_at' => now()->addMonth(),
            ]
        );

        User::firstOrCreate(
            ['email' => 'owner@demo.test'],
            [
                'business_id' => $demoBusiness->id,
                'name' => 'Demo Tenant Owner',
                'password' => Hash::make('password'),
                'role' => 'tenant_admin',
            ]
        );

        User::firstOrCreate(
            ['email' => 'agent@demo.test'],
            [
                'business_id' => $demoBusiness->id,
                'name' => 'Demo Support Agent',
                'password' => Hash::make('password'),
                'role' => 'agent',
            ]
        );
    }
}
