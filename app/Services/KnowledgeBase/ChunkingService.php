<?php

namespace App\Services\KnowledgeBase;

class ChunkingService
{
    /**
     * Split text into chunks (~400-600 tokens ≈ 1600-2200 chars) with overlap.
     *
     * @return array<int, string>
     */
    public function split(string $text, int $maxChars = 1800, int $overlapChars = 200): array
    {
        $normalized = trim(preg_replace('/\s+/u', ' ', $text) ?? $text);
        if ($normalized === '') {
            return [];
        }

        if (mb_strlen($normalized) <= $maxChars) {
            return [$normalized];
        }

        $chunks = [];
        $length = mb_strlen($normalized);
        $start = 0;
        $step = max(1, $maxChars - $overlapChars);

        while ($start < $length) {
            $slice = mb_substr($normalized, $start, $maxChars);

            // Try to break cleanly at a sentence or space boundary if not at the end
            if ($start + $maxChars < $length) {
                $lastSpace = mb_strrpos($slice, ' ');
                if ($lastSpace !== false && $lastSpace > (int) ($maxChars * 0.6)) {
                    $slice = mb_substr($slice, 0, $lastSpace);
                }
            }

            $trimmed = trim($slice);
            if ($trimmed !== '') {
                $chunks[] = $trimmed;
            }

            if ($start + mb_strlen($slice) >= $length) {
                break;
            }

            $start += max(1, mb_strlen($slice) - $overlapChars);
        }

        return $chunks;
    }
}
