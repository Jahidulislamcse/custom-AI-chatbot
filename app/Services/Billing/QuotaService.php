<?php

namespace App\Services\Billing;

use App\Models\Business;
use App\Models\KnowledgeSource;
use App\Models\TenantBrand;
use App\Models\UsageLog;
use App\Models\User;

class QuotaService
{
    public function monthlyMessagesUsed(Business $business): int
    {
        return UsageLog::withoutGlobalScope('business')
            ->where('business_id', $business->id)
            ->where('operation', 'chat_reply')
            ->where('created_at', '>=', now()->startOfMonth())
            ->count();
    }

    public function canSendAiReply(Business $business): bool
    {
        $subscription = $business->activeSubscription()->with('plan')->first();
        if (! $subscription || ! $subscription->plan) {
            return false;
        }

        return $this->monthlyMessagesUsed($business) < $subscription->plan->monthly_message_limit;
    }

    public function canAddKnowledgeSource(Business $business): bool
    {
        $subscription = $business->activeSubscription()->with('plan')->first();
        if (! $subscription || ! $subscription->plan) {
            return false;
        }

        $count = KnowledgeSource::withoutGlobalScope('business')
            ->where('business_id', $business->id)
            ->count();

        return $count < $subscription->plan->max_kb_sources;
    }

    public function canAddAgent(Business $business): bool
    {
        $subscription = $business->activeSubscription()->with('plan')->first();
        if (! $subscription || ! $subscription->plan) {
            return false;
        }

        $count = User::where('business_id', $business->id)
            ->where('role', '!=', 'super_admin')
            ->count();

        return $count < $subscription->plan->max_agents;
    }

    public function maxBusinesses(Business $business): int
    {
        $subscription = $business->activeSubscription()->with('plan')->first();

        return (int) ($subscription?->plan?->max_businesses ?? 2);
    }

    public function canAddBusiness(Business $business): bool
    {
        $limit = $this->maxBusinesses($business);
        $count = TenantBrand::withoutGlobalScope('business')
            ->where('business_id', $business->id)
            ->count();

        return $count < $limit;
    }
}
