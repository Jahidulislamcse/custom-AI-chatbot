<?php

namespace App\Services;

use App\Models\Business;
use App\Models\BusinessSetting;
use App\Models\PlatformSetting;

class SettingsService
{
    /**
     * Retrieve or initialize dynamic DB-driven settings for a business.
     */
    public function forBusiness(Business $business): BusinessSetting
    {
        return BusinessSetting::withoutGlobalScope('business')->firstOrCreate(
            ['business_id' => $business->id],
            [
                'ai_provider' => config('services.ai.default_provider', 'gemini'),
                'ai_model' => config('services.ai.default_model', 'gemini-3.5-flash-lite'),
                'system_prompt' => "You are a helpful customer support assistant for {$business->name}. Answer strictly from the provided business knowledge base.",
                'welcome_message' => "Hi! Welcome to {$business->name}. How can I help you today?",
                'fallback_message' => 'Sorry, I am having trouble connecting right now. A human agent will assist you shortly.',
                'widget_title' => $business->name,
                'widget_color' => '#0ea5e9',
                'lead_collection_enabled' => true,
                'notify_sound' => true,
                'notify_email' => false,
            ]
        );
    }

    /**
     * Resolve the active API key for a business (tenant key -> platform DB key -> .env fallback).
     */
    public function resolveApiKey(Business $business): ?string
    {
        $settings = $this->forBusiness($business);

        if (! empty($settings->encrypted_api_key)) {
            return $settings->encrypted_api_key;
        }

        $platform = PlatformSetting::first();
        if ($platform) {
            $platformKey = $settings->ai_provider === 'openai'
                ? $platform->encrypted_openai_key
                : $platform->encrypted_gemini_key;

            if (! empty($platformKey)) {
                return $platformKey;
            }
        }

        return match ($settings->ai_provider) {
            'openai' => config('services.openai.key'),
            default => config('services.gemini.key'),
        };
    }
}
