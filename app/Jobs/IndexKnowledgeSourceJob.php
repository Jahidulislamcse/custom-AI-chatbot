<?php

namespace App\Jobs;

use App\Contracts\AiProviderInterface;
use App\Contracts\VectorStoreInterface;
use App\Events\TenantNotificationBroadcasted;
use App\Models\Business;
use App\Models\KnowledgeSource;
use App\Models\TenantNotification;
use App\Models\UsageLog;
use App\Services\KnowledgeBase\ChunkingService;
use App\Services\KnowledgeBase\PdfExtractorService;
use App\Support\SafeBroadcast;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Throwable;

class IndexKnowledgeSourceJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public int $knowledgeSourceId)
    {
    }

    public function handle(
        PdfExtractorService $pdfExtractor,
        ChunkingService $chunker,
        AiProviderInterface $ai,
        VectorStoreInterface $vectorStore,
    ): void {
        $source = KnowledgeSource::withoutGlobalScope('business')->find($this->knowledgeSourceId);
        if (! $source) {
            return;
        }

        $business = Business::find($source->business_id);
        if (! $business) {
            return;
        }

        try {
            $rawText = $source->type === 'pdf' && $source->file_path
                ? $pdfExtractor->extractFromStorage($source->file_path)
                : (string) $source->content;

            $chunks = $chunker->split($rawText);
            $items = [];
            $totalTokens = 0;
            $model = 'local-hash-64';

            foreach ($chunks as $chunkText) {
                $embed = $ai->embed($business, $chunkText);
                $items[] = [
                    'chunk_text' => $chunkText,
                    'embedding' => $embed['vector'],
                ];
                $totalTokens += $embed['tokens'];
                $model = $embed['model'];
            }

            $vectorStore->upsertSourceChunks($business, $source, $items);

            if ($totalTokens > 0) {
                UsageLog::withoutGlobalScope('business')->create([
                    'business_id' => $business->id,
                    'operation' => 'embedding',
                    'model' => $model,
                    'prompt_tokens' => $totalTokens,
                    'completion_tokens' => 0,
                    'total_tokens' => $totalTokens,
                    'estimated_cost' => 0,
                ]);
            }

            $source->update([
                'status' => 'indexed',
                'error_message' => null,
            ]);
        } catch (Throwable $e) {
            $source->update([
                'status' => 'failed',
                'error_message' => $e->getMessage(),
            ]);

            $notif = TenantNotification::withoutGlobalScope('business')->create([
                'business_id' => $business->id,
                'type' => 'webhook_error',
                'title' => "Knowledge indexing failed: {$source->title}",
                'body' => $e->getMessage(),
                'action_url' => '/knowledge-base',
            ]);

            SafeBroadcast::send(new TenantNotificationBroadcasted($notif));
        }
    }
}
