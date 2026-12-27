<?php

namespace App\Services\Ai;

use App\Contracts\AiProviderInterface;
use App\DTOs\AiResponseDTO;
use App\Models\Business;
use App\Services\SettingsService;
use Illuminate\Support\Facades\Http;

class HybridAiProvider implements AiProviderInterface
{
    public function __construct(private readonly SettingsService $settingsService)
    {
    }

    public function embed(Business $business, string $text): array
    {
        $settings = $this->settingsService->forBusiness($business);
        $apiKey = $this->settingsService->resolveApiKey($business);

        if (! empty($apiKey)) {
            if ($settings->ai_provider === 'openai') {
                $res = Http::withToken($apiKey)
                    ->timeout(20)
                    ->post('https://api.openai.com/v1/embeddings', [
                        'model' => 'text-embedding-3-small',
                        'input' => $text,
                    ])->throw()->json();

                return [
                    'vector' => $res['data'][0]['embedding'] ?? $this->localEmbedding($text),
                    'tokens' => (int) ($res['usage']['total_tokens'] ?? 0),
                    'model' => 'text-embedding-3-small',
                ];
            }

            $res = Http::timeout(20)
                ->post("https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key={$apiKey}", [
                    'content' => ['parts' => [['text' => $text]]],
                ])->throw()->json();

            return [
                'vector' => $res['embedding']['values'] ?? $this->localEmbedding($text),
                'tokens' => (int) ceil(mb_strlen($text) / 4),
                'model' => 'gemini-embedding-001',
            ];
        }

        return [
            'vector' => $this->localEmbedding($text),
            'tokens' => (int) ceil(mb_strlen($text) / 4),
            'model' => 'local-hash-64',
        ];
    }

    public function chatWithTools(Business $business, string $systemPrompt, array $messages, array $tools = []): AiResponseDTO
    {
        $settings = $this->settingsService->forBusiness($business);
        $apiKey = $this->settingsService->resolveApiKey($business);

        if (empty($apiKey)) {
            return new AiResponseDTO(
                replyText: 'Demo mode: Configure your Gemini or OpenAI API key in Dynamic Settings (or Super Admin Platform Settings) to enable live AI replies.',
                model: 'demo-offline',
            );
        }

        if ($settings->ai_provider === 'openai') {
            return $this->callOpenAi($apiKey, $settings->ai_model ?: 'gpt-4o-mini', $systemPrompt, $messages, $tools);
        }

        return $this->callGemini($apiKey, $settings->ai_model ?: 'gemini-3.5-flash-lite', $systemPrompt, $messages, $tools);
    }

    private function callOpenAi(string $apiKey, string $model, string $systemPrompt, array $messages, array $tools): AiResponseDTO
    {
        $payload = [
            'model' => $model,
            'messages' => array_merge([['role' => 'system', 'content' => $systemPrompt]], $messages),
        ];

        if (! empty($tools)) {
            $payload['tools'] = array_map(fn (array $t) => [
                'type' => 'function',
                'function' => [
                    'name' => $t['name'],
                    'description' => $t['description'],
                    'parameters' => $t['parameters'],
                ],
            ], $tools);
        }

        $res = Http::withToken($apiKey)
            ->timeout(30)
            ->post('https://api.openai.com/v1/chat/completions', $payload)
            ->throw()
            ->json();

        $choice = $res['choices'][0]['message'] ?? [];
        $toolCalls = [];
        foreach ($choice['tool_calls'] ?? [] as $tc) {
            $toolCalls[] = [
                'name' => $tc['function']['name'] ?? '',
                'arguments' => json_decode($tc['function']['arguments'] ?? '{}', true) ?: [],
            ];
        }

        return new AiResponseDTO(
            replyText: trim((string) ($choice['content'] ?? '')),
            toolCalls: $toolCalls,
            model: $model,
            promptTokens: (int) ($res['usage']['prompt_tokens'] ?? 0),
            completionTokens: (int) ($res['usage']['completion_tokens'] ?? 0),
            totalTokens: (int) ($res['usage']['total_tokens'] ?? 0),
        );
    }

    private function callGemini(string $apiKey, string $model, string $systemPrompt, array $messages, array $tools): AiResponseDTO
    {
        $contents = array_map(fn (array $m) => [
            'role' => $m['role'] === 'assistant' ? 'model' : 'user',
            'parts' => [['text' => $m['content']]],
        ], $messages);

        $payload = [
            'systemInstruction' => ['parts' => [['text' => $systemPrompt]]],
            'contents' => $contents,
        ];

        if (! empty($tools)) {
            $payload['tools'] = [[
                'functionDeclarations' => array_map(fn (array $t) => [
                    'name' => $t['name'],
                    'description' => $t['description'],
                    'parameters' => $t['parameters'],
                ], $tools),
            ]];
        }

        $res = Http::timeout(30)
            ->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}", $payload)
            ->throw()
            ->json();

        $parts = $res['candidates'][0]['content']['parts'] ?? [];
        $replyText = '';
        $toolCalls = [];
        foreach ($parts as $part) {
            if (isset($part['text'])) {
                $replyText .= $part['text'];
            }
            if (isset($part['functionCall'])) {
                $toolCalls[] = [
                    'name' => $part['functionCall']['name'] ?? '',
                    'arguments' => $part['functionCall']['args'] ?? [],
                ];
            }
        }

        $meta = $res['usageMetadata'] ?? [];

        return new AiResponseDTO(
            replyText: trim($replyText),
            toolCalls: $toolCalls,
            model: $model,
            promptTokens: (int) ($meta['promptTokenCount'] ?? 0),
            completionTokens: (int) ($meta['candidatesTokenCount'] ?? 0),
            totalTokens: (int) ($meta['totalTokenCount'] ?? 0),
        );
    }

    /**
     * @return array<int, float>
     */
    private function localEmbedding(string $text): array
    {
        $vec = array_fill(0, 64, 0.0);
        $words = preg_split('/\W+/u', mb_strtolower($text), -1, PREG_SPLIT_NO_EMPTY) ?: [];

        foreach ($words as $w) {
            $idx = abs(crc32($w)) % 64;
            $vec[$idx] += 1.0;
        }

        $norm = sqrt(array_sum(array_map(fn ($v) => $v * $v, $vec)));
        if ($norm > 0.0) {
            $vec = array_map(fn ($v) => $v / $norm, $vec);
        }

        return $vec;
    }
}
