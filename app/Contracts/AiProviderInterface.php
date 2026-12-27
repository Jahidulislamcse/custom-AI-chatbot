<?php

namespace App\Contracts;

use App\DTOs\AiResponseDTO;
use App\Models\Business;

interface AiProviderInterface
{
    /**
     * Generate a vector embedding for a given text.
     *
     * @return array{vector: array<int, float>, tokens: int, model: string}
     */
    public function embed(Business $business, string $text): array;

    /**
     * Generate a chat completion with optional tool/function definitions.
     *
     * @param  array<int, array{role: string, content: string}>  $messages
     * @param  array<int, array<string, mixed>>  $tools
     */
    public function chatWithTools(Business $business, string $systemPrompt, array $messages, array $tools = []): AiResponseDTO;
}
