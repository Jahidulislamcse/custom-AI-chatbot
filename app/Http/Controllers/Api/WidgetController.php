<?php

namespace App\Http\Controllers\Api;

use App\Events\MessageReceived;
use App\Http\Controllers\Controller;
use App\Jobs\ProcessIncomingMessageJob;
use App\Models\Business;
use App\Models\Conversation;
use App\Models\Message;
use App\Services\SettingsService;
use App\Support\SafeBroadcast;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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
}
