<?php

use App\Http\Controllers\Api\MetaWebhookController;
use App\Http\Controllers\Api\WidgetController;
use App\Http\Middleware\VerifyMetaSignature;
use Illuminate\Support\Facades\Route;

// Public Website Widget API (Rate-Limited)
Route::prefix('widget/{widgetKey}')->middleware('throttle:30,1')->group(function () {
    Route::post('/session', [WidgetController::class, 'session']);
    Route::post('/messages', [WidgetController::class, 'sendMessage']);
    Route::get('/messages', [WidgetController::class, 'messages']);
    Route::post('/contact', [WidgetController::class, 'contact']);
});

// Meta Graph API Webhooks (Facebook Messenger, Instagram DM & WhatsApp)
Route::middleware('throttle:120,1')->group(function () {
    Route::get('/webhooks/meta', [MetaWebhookController::class, 'verify']);
    Route::post('/webhooks/meta', [MetaWebhookController::class, 'handle'])
        ->middleware(VerifyMetaSignature::class);
});
