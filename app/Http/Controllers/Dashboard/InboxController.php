<?php

namespace App\Http\Controllers\Dashboard;

use App\Events\MessageReceived;
use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Message;
use App\Services\Channels\ChannelFactory;
use App\Services\SettingsService;
use App\Support\SafeBroadcast;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class InboxController extends Controller
{
    private const DEFAULT_CANNED_REPLIES = [
        'Hi! Thanks for reaching out. How can I assist you today?',
        'I am checking this with our team and will update you shortly.',
        'Could you please share your phone number or email so we can follow up?',
        'Thank you for contacting us! Let me know if you need anything else.',
    ];

    public function index(Request $request, SettingsService $settingsService): Response
    {
        $conversations = Conversation::with(['messages' => fn ($q) => $q->orderBy('id'), 'assignedAgent:id,name', 'lead'])
            ->orderByDesc('last_message_at')
            ->orderByDesc('id')
            ->get();

        $selectedId = $request->integer('conversation_id') ?: $conversations->first()?->id;
        $business = $request->user()->business;
        $savedReplies = $business ? ($settingsService->forBusiness($business)->quick_replies_json ?? []) : [];

        return Inertia::render('Inbox/LiveInbox', [
            'conversations' => $conversations,
            'selectedId' => $selectedId,
            'cannedReplies' => ! empty($savedReplies) ? array_values($savedReplies) : self::DEFAULT_CANNED_REPLIES,
        ]);
    }

    public function updateCannedReplies(Request $request, SettingsService $settingsService): RedirectResponse
    {
        $data = $request->validate([
            'replies' => ['present', 'array', 'max:30'],
            'replies.*' => ['required', 'string', 'max:1000'],
        ]);

        $clean = array_values(array_filter(array_map('trim', $data['replies']), fn ($v) => $v !== ''));
        $settings = $settingsService->forBusiness($request->user()->business);
        $settings->update(['quick_replies_json' => $clean]);

        return back()->with('status', 'Quick canned replies updated.');
    }

    public function reply(Request $request, int $id, ChannelFactory $channelFactory): RedirectResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:4000'],
        ]);

        $conversation = Conversation::findOrFail($id);

        if ($conversation->status === 'bot_active') {
            $conversation->update([
                'status' => 'human_handover',
                'assigned_agent_id' => $request->user()->id,
            ]);
        }

        $msg = Message::create([
            'business_id' => $conversation->business_id,
            'conversation_id' => $conversation->id,
            'sender_type' => 'agent',
            'sender_id' => $request->user()->id,
            'content' => $data['message'],
        ]);

        $conversation->update(['last_message_at' => now()]);

        SafeBroadcast::send(new MessageReceived($msg));

        try {
            $channelFactory->make($conversation->channel)->sendMessage($conversation, $data['message']);
        } catch (\Throwable $e) {
            Log::warning('Inbox reply channel delivery failed', [
                'conversation_id' => $conversation->id,
                'channel' => $conversation->channel,
                'error' => $e->getMessage(),
            ]);

            return back()->with('error', 'Saved reply in inbox, but ' . strtoupper($conversation->channel) . ' delivery failed: ' . $e->getMessage());
        }

        return back();
    }

    public function handover(Request $request, int $id): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:bot_active,human_handover,closed'],
        ]);

        $conversation = Conversation::findOrFail($id);

        $conversation->update([
            'status' => $data['status'],
            'assigned_agent_id' => $data['status'] === 'human_handover' ? $request->user()->id : null,
        ]);

        return back();
    }
}
