<?php

namespace App\DTOs;

class AiResponseDTO
{
    /**
     * @param  array<int, array{name: string, arguments: array<string, mixed>}>  $toolCalls
     */
    public function __construct(
        public readonly string $replyText,
        public readonly array $toolCalls = [],
        public readonly string $model = '',
        public readonly int $promptTokens = 0,
        public readonly int $completionTokens = 0,
        public readonly int $totalTokens = 0,
    ) {
    }
}
