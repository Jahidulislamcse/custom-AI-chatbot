<?php

namespace App\Services\Channels;

use App\Contracts\ChannelAdapterInterface;
use App\Models\ChannelConnection;
use App\Models\Conversation;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MetaMessengerAdapter implements ChannelAdapterInterface
{
    public function sendMessage(Conversation $conversation, string $text): void
    {
        $connection = ChannelConnection::withoutGlobalScope('business')
            ->where('business_id', $conversation->business_id)
            ->where('channel', 'messenger')
            ->where('is_active', true)
            ->first();

        if (! $connection || empty($connection->access_token)) {
            Log::warning('No active Messenger connection for business', ['business_id' => $conversation->business_id]);
            return;
        }

        Http::timeout(15)->post('https://graph.facebook.com/v21.0/me/messages', [
            'recipient' => ['id' => $conversation->external_user_id],
            'message' => ['text' => $text],
            'access_token' => $connection->access_token,
        ])->throw();
    }
}
