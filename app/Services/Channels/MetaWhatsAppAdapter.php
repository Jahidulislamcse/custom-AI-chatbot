<?php

namespace App\Services\Channels;

use App\Contracts\ChannelAdapterInterface;
use App\Models\ChannelConnection;
use App\Models\Conversation;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MetaWhatsAppAdapter implements ChannelAdapterInterface
{
    public function sendMessage(Conversation $conversation, string $text): void
    {
        $connection = ChannelConnection::withoutGlobalScope('business')
            ->where('business_id', $conversation->business_id)
            ->where('channel', 'whatsapp')
            ->where('is_active', true)
            ->first();

        if (! $connection || empty($connection->access_token)) {
            Log::warning('No active WhatsApp connection for business', ['business_id' => $conversation->business_id]);
            return;
        }

        Http::withToken($connection->access_token)
            ->timeout(15)
            ->post("https://graph.facebook.com/v21.0/{$connection->external_account_id}/messages", [
                'messaging_product' => 'whatsapp',
                'to' => $conversation->external_user_id,
                'type' => 'text',
                'text' => ['body' => $text],
            ])->throw();
    }
}
