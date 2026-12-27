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

    /**
     * Deterministically capture or update a lead from an incoming message
     * (all WhatsApp conversations, plus any message containing phone/email/name).
     */
    public function captureFromMessage(Business $business, Conversation $conversation, string $messageText): ?Lead
    {
        $trimmed = trim($messageText);
        $extractedPhone = $this->extractPhone($trimmed);
        $extractedEmail = $this->extractEmail($trimmed);
        $extractedName = $this->extractName($trimmed);

        $isWhatsApp = $conversation->channel === 'whatsapp';

        if (! $isWhatsApp && $extractedPhone === null && $extractedEmail === null && $extractedName === null) {
            return null;
        }

        $existing = Lead::withoutGlobalScope('business')
            ->where('conversation_id', $conversation->id)
            ->first();

        $phone = $extractedPhone
            ?? ($existing?->phone ?: ($isWhatsApp ? $this->normalizeWhatsAppPhone($conversation->external_user_id) : null));

        $name = $extractedName
            ?? ($existing?->name ?: $this->cleanString($conversation->customer_name));

        $inquiry = null;
        if ($trimmed !== '' && ! str_starts_with($trimmed, '[')) {
            $existingInquiry = trim((string) ($existing?->inquiry ?? ''));
            if ($existingInquiry === '' || mb_strlen($existingInquiry) <= 10) {
                $inquiry = mb_substr($trimmed, 0, 500);
            }
        }

        return $this->upsertFromAi($business, $conversation, [
            'name' => $name,
            'phone' => $phone,
            'email' => $extractedEmail,
            'inquiry' => $inquiry,
        ]);
    }

    private function extractPhone(string $text): ?string
    {
        if ($text === '' || ! preg_match('/(?<!\d)(\+?\d[\d\s\-()]{6,16}\d)(?!\d)/', $text, $matches)) {
            return null;
        }

        $candidate = preg_replace('/[^\d+]/', '', $matches[1]) ?? '';
        $digits = ltrim($candidate, '+');
        $len = strlen($digits);

        if ($len < 8 || $len > 15) {
            return null;
        }

        return $candidate;
    }

    private function extractEmail(string $text): ?string
    {
        if ($text === '' || ! preg_match('/[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}/i', $text, $matches)) {
            return null;
        }

        return strtolower($matches[0]);
    }

    private function extractName(string $text): ?string
    {
        if ($text === '') {
            return null;
        }

        if (preg_match('/(?:my\s+name\s+is|i\s+am|i\'m|name\s*[:\-])\s*([A-Za-z][A-Za-z.\'\-]*(?:\s+[A-Za-z][A-Za-z.\'\-]*){0,3})/i', $text, $matches)) {
            $name = preg_split('/\b(?:and|from|phone|number|mobile|email|my|is)\b/i', $matches[1])[0] ?? '';
            $name = trim($name, " \t\n\r\0\x0B.,:-");
            if (mb_strlen($name) >= 2 && mb_strlen($name) <= 60) {
                return $name;
            }
        }

        if (preg_match('/(?:আমার\s*নাম|নাম\s*[:\-]?)\s*([^\n,।0-9+@]{2,40})/u', $text, $matches)) {
            $name = trim($matches[1]);
            if (mb_strlen($name) >= 2) {
                return $name;
            }
        }

        return null;
    }

    private function normalizeWhatsAppPhone(?string $externalId): ?string
    {
        $digits = preg_replace('/\D/', '', (string) $externalId) ?? '';
        if ($digits === '') {
            return null;
        }

        return '+' . $digits;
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
