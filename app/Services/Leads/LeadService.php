<?php

namespace App\Services\Leads;

use App\Events\TenantNotificationBroadcasted;
use App\Models\Business;
use App\Models\Conversation;
use App\Models\Lead;
use App\Models\TenantNotification;
use App\Support\SafeBroadcast;

class LeadService
{
    /**
     * Upsert a captured lead for a conversation so partial details merge cleanly.
     *
     * @param  array<string, mixed>  $args
     */
    public function upsertFromAi(Business $business, Conversation $conversation, array $args): Lead
    {
        $existing = Lead::withoutGlobalScope('business')
            ->where('conversation_id', $conversation->id)
            ->first();

        $isNew = $existing === null;

        $payload = array_filter([
            'name' => $this->cleanString($args['name'] ?? null),
            'phone' => $this->cleanString($args['phone'] ?? null),
            'email' => $this->cleanString($args['email'] ?? null),
            'inquiry' => $this->cleanString($args['inquiry'] ?? null),
        ], fn ($v) => $v !== null);

        if ($existing) {
            $existing->update($payload);
            $lead = $existing->fresh();
        } else {
            $lead = Lead::withoutGlobalScope('business')->create([
                'business_id' => $business->id,
                'conversation_id' => $conversation->id,
                'channel' => $conversation->channel,
                'status' => 'new',
                ...$payload,
            ]);
        }

        if (! empty($lead->name) && empty($conversation->customer_name)) {
            $conversation->update(['customer_name' => $lead->name]);
        }

        if ($isNew) {
            $notif = TenantNotification::withoutGlobalScope('business')->create([
                'business_id' => $business->id,
                'type' => 'new_lead',
                'title' => 'New Lead Captured' . ($lead->name ? ": {$lead->name}" : ''),
                'body' => trim(implode(' • ', array_filter([$lead->phone, $lead->email, $lead->inquiry]))),
                'action_url' => '/leads',
            ]);

            SafeBroadcast::send(new TenantNotificationBroadcasted($notif));
        }

        return $lead;
    }

    private function cleanString(mixed $val): ?string
    {
        if (! is_string($val)) {
            return null;
        }
        $trimmed = trim($val);

        return $trimmed !== '' ? $trimmed : null;
    }
}
