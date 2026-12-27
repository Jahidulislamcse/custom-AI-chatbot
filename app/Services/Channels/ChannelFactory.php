<?php

namespace App\Services\Channels;

use App\Contracts\ChannelAdapterInterface;
use InvalidArgumentException;

class ChannelFactory
{
    public function make(string $channel): ChannelAdapterInterface
    {
        return match ($channel) {
            'web' => app(WebWidgetAdapter::class),
            'messenger' => app(MetaMessengerAdapter::class),
            'instagram' => app(MetaInstagramAdapter::class),
            'whatsapp' => app(MetaWhatsAppAdapter::class),
            default => throw new InvalidArgumentException("Unsupported channel: {$channel}"),
        };
    }
}
