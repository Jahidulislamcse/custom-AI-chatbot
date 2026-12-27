<?php

namespace App\Http\Controllers\Dashboard;

use App\Events\MessageReceived;
use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Message;
use App\Services\Channels\ChannelFactory;
use App\Support\SafeBroadcast;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class InboxController extends Controller
{
    public function index(Request $request): Response
    {
        $conversations = Conversation::with(['messages' => fn ($q) => $q->orderBy('id'), 'assignedAgent:id,name', 'lead'])
            ->orderByDesc('last_message_at')
            ->orderByDesc('id')
            ->get();

        $selectedId = $request->integer('conversation_id') ?: $conversations->first()?->id;

        return Inertia::render('Inbox/LiveInbox', [
            'conversations' => $conversations,
            'selectedId' => $selectedId,
        ]);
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
