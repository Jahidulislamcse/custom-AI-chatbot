<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TenantBrand extends Model
{
    use BelongsToBusiness;

    protected $fillable = [
        'business_id',
        'name',
        'description',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function channels(): HasMany
    {
        return $this->hasMany(ChannelConnection::class, 'tenant_brand_id');
    }

    public function knowledgeSources(): HasMany
    {
        return $this->hasMany(KnowledgeSource::class, 'tenant_brand_id');
    }
}
