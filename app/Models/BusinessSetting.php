<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Model;

class BusinessSetting extends Model
{
    use BelongsToBusiness;

    protected $fillable = [
        'business_id',
        'ai_provider',
        'ai_model',
        'encrypted_api_key',
        'system_prompt',
        'welcome_message',
        'fallback_message',
        'offline_message',
        'widget_title',
        'widget_color',
        'bot_avatar_path',
        'quick_replies_json',
        'working_hours_json',
        'lead_collection_enabled',
        'notify_sound',
        'notify_email',
    ];

    protected $hidden = [
        'encrypted_api_key',
    ];

    protected function casts(): array
    {
        return [
            'encrypted_api_key' => 'encrypted',
            'working_hours_json' => 'array',
            'quick_replies_json' => 'array',
            'lead_collection_enabled' => 'boolean',
            'notify_sound' => 'boolean',
            'notify_email' => 'boolean',
        ];
    }
}
