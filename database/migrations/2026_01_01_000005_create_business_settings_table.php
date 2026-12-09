<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('business_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('business_id')->unique()->constrained('businesses')->cascadeOnDelete();
            $table->string('ai_provider')->default('gemini'); // gemini, openai
            $table->string('ai_model')->default('gemini-2.5-flash');
            $table->text('encrypted_api_key')->nullable();
            $table->text('system_prompt')->nullable();
            $table->text('welcome_message')->nullable();
            $table->text('fallback_message')->nullable();
            $table->string('widget_title')->default('Chat with us');
            $table->string('widget_color', 20)->default('#0ea5e9');
            $table->json('working_hours_json')->nullable();
            $table->boolean('lead_collection_enabled')->default(true);
            $table->boolean('notify_sound')->default(true);
            $table->boolean('notify_email')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('business_settings');
    }
};
