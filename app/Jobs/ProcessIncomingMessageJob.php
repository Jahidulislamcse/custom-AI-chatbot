<?php

namespace App\Jobs;

use App\Events\MessageReceived;
use App\Models\Business;
use App\Models\Conversation;
use App\Models\Message;
use App\Services\Ai\AiChatService;
use App\Services\Channels\ChannelFactory;
use App\Services\Leads\LeadService;
use App\Support\SafeBroadcast;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class ProcessIncomingMessageJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(
        public int $conversationId,
        public string $userText,
        public bool $isUnsupportedMedia = false,
    ) {
    }

    public function handle(AiChatService $aiChatService, ChannelFactory $channelFactory, LeadService $leadService): void
    {
        $conversation = Conversation::withoutGlobalScope('business')->find($this->conversationId);
        if (! $conversation) {
            return;
        }

        $business = Business::find($conversation->business_id);
        if (! $business || ! $business->is_active) {
            return;
        }

        if (! $this->isUnsupportedMedia) {
            $leadService->captureFromMessage($business, $conversation, $this->userText);
        } elseif ($conversation->channel === 'whatsapp') {
            $leadService->captureFromMessage($business, $conversation, '');
        }

        if ($conversation->status !== 'bot_active') {
            return;
        }

        if ($this->isUnsupportedMedia) {
            $replyText = 'I currently support text messages only. Please type your question and I will be happy to help!';
            $aiTriggeredHandover = false;
        } else {
            $result = $aiChatService->generateReply($business, $conversation, $this->userText);
            $replyText = $result['reply'];
            $aiTriggeredHandover = $result['handover'];
        }

        // Race-condition guard: if a human agent took over while AI was generating, discard AI reply
        $freshStatus = $conversation->fresh()?->status;
        if ($freshStatus !== 'bot_active' && ! $aiTriggeredHandover) {
            return;
        }

        $botMessage = Message::withoutGlobalScope('business')->create([
            'business_id' => $business->id,
            'conversation_id' => $conversation->id,
            'sender_type' => 'bot',
            'content' => $replyText,
        ]);

        $conversation->update(['last_message_at' => now()]);

        SafeBroadcast::send(new MessageReceived($botMessage));

        $channelFactory->make($conversation->channel)->sendMessage($conversation, $replyText);
    }
}
