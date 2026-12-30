<?php

namespace App\Services\KnowledgeBase;

use App\Contracts\VectorStoreInterface;
use App\Models\Business;
use App\Models\ChannelConnection;
use App\Models\KnowledgeChunk;
use App\Models\KnowledgeSource;

class DatabaseVectorStore implements VectorStoreInterface
{
    public function upsertSourceChunks(Business $business, KnowledgeSource $source, array $items): void
    {
        $this->deleteBySource($business, $source);

        foreach ($items as $item) {
            KnowledgeChunk::withoutGlobalScope('business')->create([
                'business_id' => $business->id,
                'knowledge_source_id' => $source->id,
                'chunk_text' => $item['chunk_text'],
                'embedding_json' => $item['embedding'],
            ]);
        }
    }

    public function deleteBySource(Business $business, KnowledgeSource $source): void
    {
        KnowledgeChunk::withoutGlobalScope('business')
            ->where('business_id', $business->id)
            ->where('knowledge_source_id', $source->id)
            ->delete();
    }

    public function search(Business $business, array $queryVector, int $topK = 4, ?int $channelConnectionId = null, ?int $tenantBrandId = null): array
    {
        if ($channelConnectionId !== null && $tenantBrandId === null) {
            $tenantBrandId = ChannelConnection::withoutGlobalScope('business')
                ->where('id', $channelConnectionId)
                ->value('tenant_brand_id');
            $tenantBrandId = $tenantBrandId ? (int) $tenantBrandId : null;
        }

        $query = KnowledgeChunk::withoutGlobalScope('business')
            ->where('business_id', $business->id);

        if ($channelConnectionId !== null || $tenantBrandId !== null) {
            $allowedSourceIds = KnowledgeSource::withoutGlobalScope('business')
                ->where('business_id', $business->id)
                ->get(['id', 'tenant_brand_id', 'target_connection_ids'])
                ->filter(function (KnowledgeSource $src) use ($channelConnectionId, $tenantBrandId) {
                    if ($src->tenant_brand_id !== null) {
                        return $tenantBrandId !== null && (int) $src->tenant_brand_id === $tenantBrandId;
                    }

                    $targets = $src->target_connection_ids;
                    if (! empty($targets)) {
                        return $channelConnectionId !== null
                            && in_array($channelConnectionId, array_map('intval', $targets), true);
                    }

                    return true;
                })
                ->pluck('id')
                ->all();

            if (empty($allowedSourceIds)) {
                return [];
            }

            $query->whereIn('knowledge_source_id', $allowedSourceIds);
        }

        $chunks = $query->get(['id', 'knowledge_source_id', 'chunk_text', 'embedding_json']);

        $scored = [];
        foreach ($chunks as $chunk) {
            $vec = $chunk->embedding_json ?? [];
            if (empty($vec)) {
                continue;
            }
            $score = $this->cosineSimilarity($queryVector, $vec);
            $scored[] = [
                'chunk_text' => $chunk->chunk_text,
                'score' => $score,
                'source_id' => $chunk->knowledge_source_id,
            ];
        }

        usort($scored, fn (array $a, array $b) => $b['score'] <=> $a['score']);

        return array_slice($scored, 0, $topK);
    }

    /**
     * @param  array<int, float>  $a
     * @param  array<int, float>  $b
     */
    private function cosineSimilarity(array $a, array $b): float
    {
        $len = min(count($a), count($b));
        if ($len === 0) {
            return 0.0;
        }

        $dot = 0.0;
        $normA = 0.0;
        $normB = 0.0;

        for ($i = 0; $i < $len; $i++) {
            $va = (float) $a[$i];
            $vb = (float) $b[$i];
            $dot += $va * $vb;
            $normA += $va * $va;
            $normB += $vb * $vb;
        }

        $denom = sqrt($normA) * sqrt($normB);

        return $denom > 0.0 ? $dot / $denom : 0.0;
    }
}
