<?php

namespace App\Contracts;

use App\Models\Business;
use App\Models\KnowledgeSource;

interface VectorStoreInterface
{
    /**
     * Store chunk embeddings for a knowledge source.
     *
     * @param  array<int, array{chunk_text: string, embedding: array<int, float>}>  $items
     */
    public function upsertSourceChunks(Business $business, KnowledgeSource $source, array $items): void;

    /**
     * Delete all stored chunks/vectors for a knowledge source.
     */
    public function deleteBySource(Business $business, KnowledgeSource $source): void;

    /**
     * Return top-K most relevant chunk texts filtered strictly by business_id.
     *
     * @param  array<int, float>  $queryVector
     * @return array<int, array{chunk_text: string, score: float, source_id: int}>
     */
    public function search(Business $business, array $queryVector, int $topK = 4, ?int $channelConnectionId = null, ?int $tenantBrandId = null): array;
}
