<?php

namespace App\Http\Controllers\Api;

use App\Events\MessageReceived;
use App\Http\Controllers\Controller;
use App\Jobs\ProcessIncomingMessageJob;
use App\Models\Business;
use App\Models\Conversation;
use App\Models\Message;
use App\Services\Leads\LeadService;
use App\Services\SettingsService;
use App\Support\SafeBroadcast;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class WidgetController extends Controller
{
    public function session(Request $request, string $widgetKey, SettingsService $settingsService): JsonResponse
    {
        $business = Business::where('widget_key', $widgetKey)->where('is_active', true)->firstOrFail();
        $settings = $settingsService->forBusiness($business);

        $data = $request->validate([
            'visitor_id' => ['required', 'string', 'max:120'],
        ]);

        $conversation = Conversation::withoutGlobalScope('business')->firstOrCreate(
            [
                'business_id' => $business->id,
                'channel' => 'web',
                'external_user_id' => $data['visitor_id'],
            ],
            [
                'status' => 'bot_active',
                'last_message_at' => now(),
            ]
        );

        $messages = Message::withoutGlobalScope('business')
            ->where('conversation_id', $conversation->id)
            ->orderBy('id')
            ->get(['id', 'sender_type', 'content', 'created_at']);

        return response()->json([
            'conversation_id' => $conversation->id,
            'status' => $conversation->status,
            'widget' => [
                'title' => $settings->widget_title ?: $business->name,
                'color' => $settings->widget_color ?: '#0ea5e9',
                'welcome_message' => $settings->welcome_message ?: "Hi! How can we help you today?",
            ],
            'messages' => $messages,
        ]);
    }

    public function sendMessage(Request $request, string $widgetKey): JsonResponse
    {
        $business = Business::where('widget_key', $widgetKey)->where('is_active', true)->firstOrFail();

        $data = $request->validate([
            'visitor_id' => ['required', 'string', 'max:120'],
            'message' => ['required', 'string', 'max:4000'],
        ]);

        $conversation = Conversation::withoutGlobalScope('business')->firstOrCreate(
            [
                'business_id' => $business->id,
                'channel' => 'web',
                'external_user_id' => $data['visitor_id'],
            ],
            [
                'status' => 'bot_active',
                'last_message_at' => now(),
            ]
        );

        $userMessage = Message::withoutGlobalScope('business')->create([
            'business_id' => $business->id,
            'conversation_id' => $conversation->id,
            'sender_type' => 'user',
            'content' => $data['message'],
        ]);

        $conversation->update(['last_message_at' => now()]);

        SafeBroadcast::send(new MessageReceived($userMessage));

        ProcessIncomingMessageJob::dispatch($conversation->id, $data['message']);

        return response()->json([
            'ok' => true,
            'message_id' => $userMessage->id,
            'conversation_id' => $conversation->id,
        ]);
    }

    public function messages(Request $request, string $widgetKey): JsonResponse
    {
        $business = Business::where('widget_key', $widgetKey)->where('is_active', true)->firstOrFail();

        $data = $request->validate([
            'visitor_id' => ['required', 'string', 'max:120'],
            'after_id' => ['nullable', 'integer', 'min:0'],
        ]);

        $conversation = Conversation::withoutGlobalScope('business')
            ->where('business_id', $business->id)
            ->where('channel', 'web')
            ->where('external_user_id', $data['visitor_id'])
            ->first();

        if (! $conversation) {
            return response()->json(['messages' => []]);
        }

        $messages = Message::withoutGlobalScope('business')
            ->where('conversation_id', $conversation->id)
            ->where('id', '>', (int) ($data['after_id'] ?? 0))
            ->orderBy('id')
            ->get(['id', 'sender_type', 'content', 'created_at']);

        return response()->json(['messages' => $messages]);
    }

    /**
     * Receive a submission from any external website's Contact Us page/form.
     * Stores the message in Live Inbox and captures/updates a Lead in Lead CRM.
     */
    public function contact(Request $request, string $widgetKey, LeadService $leadService): JsonResponse|RedirectResponse
    {
        $business = Business::where('widget_key', $widgetKey)->where('is_active', true)->firstOrFail();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:150'],
            'phone' => ['nullable', 'string', 'max:40'],
            'subject' => ['nullable', 'string', 'max:200'],
            'message' => ['required', 'string', 'max:4000'],
            'redirect_to' => ['nullable', 'url', 'max:500'],
        ]);

        $contactKey = trim((string) ($data['email'] ?? $data['phone'] ?? ''));
        $externalUserId = 'contact:' . ($contactKey !== '' ? strtolower($contactKey) : (string) Str::uuid());

        $conversation = Conversation::withoutGlobalScope('business')->firstOrCreate(
            [
                'business_id' => $business->id,
                'channel' => 'web',
                'external_user_id' => $externalUserId,
            ],
            [
                'customer_name' => $data['name'],
                'status' => 'human_handover',
                'last_message_at' => now(),
            ]
        );

        $subject = trim((string) ($data['subject'] ?? ''));
        $body = $subject !== ''
            ? "Contact Form ({$subject}):\n{$data['message']}"
            : "Contact Form:\n{$data['message']}";

        $userMessage = Message::withoutGlobalScope('business')->create([
            'business_id' => $business->id,
            'conversation_id' => $conversation->id,
            'sender_type' => 'user',
            'content' => $body,
        ]);

        $conversation->update([
            'customer_name' => $conversation->customer_name ?: $data['name'],
            'last_message_at' => now(),
        ]);

        SafeBroadcast::send(new MessageReceived($userMessage));

        $lead = $leadService->upsertFromAi($business, $conversation, [
            'name' => $data['name'],
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'inquiry' => mb_substr($subject !== '' ? "{$subject} — {$data['message']}" : $data['message'], 0, 500),
        ]);

        if (! empty($data['redirect_to']) && ! $request->expectsJson()) {
            $separator = str_contains($data['redirect_to'], '?') ? '&' : '?';

            return redirect()->away($data['redirect_to'] . $separator . 'submitted=1');
        }

        return response()->json([
            'ok' => true,
            'conversation_id' => $conversation->id,
            'lead_id' => $lead->id,
            'message' => 'Thank you! Your message has been received.',
        ], 201);
    }
}
