<?php

namespace App\Services\KnowledgeBase;

use App\Contracts\AiProviderInterface;
use App\Contracts\VectorStoreInterface;
use App\Models\Business;

class KnowledgeBaseService
{
    public function __construct(
        private readonly AiProviderInterface $ai,
        private readonly VectorStoreInterface $vectorStore,
    ) {
    }

    /**
     * Embed a customer query and return top-K relevant chunks for this business.
     *
     * @return array<int, array{chunk_text: string, score: float, source_id: int}>
     */
    public function retrieveContext(Business $business, string $query, int $topK = 4, ?int $channelConnectionId = null, ?int $tenantBrandId = null): array
    {
        $embed = $this->ai->embed($business, $query);

        return $this->vectorStore->search($business, $embed['vector'], $topK, $channelConnectionId, $tenantBrandId);
    }
}
