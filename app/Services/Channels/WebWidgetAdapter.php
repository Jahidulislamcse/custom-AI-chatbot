<?php

namespace App\Services\Channels;

use App\Contracts\ChannelAdapterInterface;
use App\Models\Conversation;

class WebWidgetAdapter implements ChannelAdapterInterface
{
    public function sendMessage(Conversation $conversation, string $text): void
    {
        // Website widget messages are delivered via MessageReceived broadcast & /messages polling.
    }
}
