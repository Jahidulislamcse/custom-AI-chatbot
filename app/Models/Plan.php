<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Plan extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'description',
        'price_bdt',
        'monthly_message_limit',
        'max_kb_sources',
        'max_agents',
        'max_businesses',
        'features_json',
        'is_active',
        'is_popular',
    ];

    protected function casts(): array
    {
        return [
            'features_json' => 'array',
            'is_active' => 'boolean',
            'is_popular' => 'boolean',
        ];
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }
}
