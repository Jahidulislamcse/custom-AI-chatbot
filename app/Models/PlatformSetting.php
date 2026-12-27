<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlatformSetting extends Model
{
    protected $fillable = [
        'platform_name',
        'logo_path',
        'favicon_path',
        'sliders_json',
        'support_email',
        'support_phone',
        'footer_text',
        'default_ai_provider',
        'default_ai_model',
        'encrypted_gemini_key',
        'encrypted_openai_key',
        'meta_app_id',
        'encrypted_meta_app_secret',
        'meta_verify_token',
        'allow_registration',
        'maintenance_mode',
    ];

    protected $hidden = [
        'encrypted_gemini_key',
        'encrypted_openai_key',
        'encrypted_meta_app_secret',
    ];

    protected function casts(): array
    {
        return [
            'sliders_json' => 'array',
            'encrypted_gemini_key' => 'encrypted',
            'encrypted_openai_key' => 'encrypted',
            'encrypted_meta_app_secret' => 'encrypted',
            'allow_registration' => 'boolean',
            'maintenance_mode' => 'boolean',
        ];
    }

    public static function current(): self
    {
        return static::firstOrCreate([], [
            'platform_name' => 'ChatBot SaaS',
            'default_ai_provider' => config('services.ai.default_provider', 'gemini'),
            'default_ai_model' => config('services.ai.default_model', 'gemini-3.5-flash-lite'),
            'allow_registration' => true,
        ]);
    }
}
