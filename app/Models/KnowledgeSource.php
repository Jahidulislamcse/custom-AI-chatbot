<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class KnowledgeSource extends Model
{
    use BelongsToBusiness;

    protected $fillable = [
        'business_id',
        'type',
        'title',
        'content',
        'file_path',
        'target_connection_ids',
        'status',
        'error_message',
    ];

    protected function casts(): array
    {
        return [
            'target_connection_ids' => 'array',
        ];
    }

    public function chunks(): HasMany
    {
        return $this->hasMany(KnowledgeChunk::class);
    }
}
