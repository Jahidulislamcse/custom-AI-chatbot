<?php

namespace App\DTOs;

class IncomingMessageDTO
{
    public function __construct(
        public readonly int $businessId,
        public readonly string $channel, // web, messenger, instagram
        public readonly string $externalUserId,
        public readonly string $text,
        public readonly ?string $externalMessageId = null,
        public readonly ?string $customerName = null,
        public readonly bool $isUnsupportedMedia = false,
    ) {
    }
}
