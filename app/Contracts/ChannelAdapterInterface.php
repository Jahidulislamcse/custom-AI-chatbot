<?php

namespace App\Contracts;

use App\Models\Conversation;

interface ChannelAdapterInterface
{
    public function sendMessage(Conversation $conversation, string $text): void;
}
