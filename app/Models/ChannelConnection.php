<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ChannelConnection extends Model
{
    use BelongsToBusiness;

    protected $fillable = [
        'business_id',
        'tenant_brand_id',
        'channel',
        'external_account_id',
        'account_name',
        'access_token',
        'is_active',
    ];

    protected $hidden = [
        'access_token',
    ];

    protected function casts(): array
    {
        return [
            'access_token' => 'encrypted',
            'is_active' => 'boolean',
        ];
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(TenantBrand::class, 'tenant_brand_id');
    }

    /**
     * Resolve the exact active channel connection for a conversation, falling back to first active channel.
     */
    public static function resolveForConversation(Conversation $conversation, string $channel): ?self
    {
        if ($conversation->channel_connection_id) {
            $exact = self::withoutGlobalScope('business')
                ->where('id', $conversation->channel_connection_id)
                ->where('business_id', $conversation->business_id)
                ->where('is_active', true)
                ->first();

            if ($exact) {
                return $exact;
            }
        }

        return self::withoutGlobalScope('business')
            ->where('business_id', $conversation->business_id)
            ->where('channel', $channel)
            ->where('is_active', true)
            ->first();
    }
}
