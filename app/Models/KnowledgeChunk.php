<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class KnowledgeChunk extends Model
{
    use BelongsToBusiness;

    protected $fillable = [
        'business_id',
        'knowledge_source_id',
        'chunk_text',
        'vector_id',
        'embedding_json',
    ];

    protected function casts(): array
    {
        return [
            'embedding_json' => 'array',
        ];
    }

    public function source(): BelongsTo
    {
        return $this->belongsTo(KnowledgeSource::class, 'knowledge_source_id');
    }
}
