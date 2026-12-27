<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('platform_settings', function (Blueprint $table) {
            $table->id();
            $table->string('platform_name')->default('ChatBot SaaS');
            $table->string('default_ai_provider')->default('gemini');
            $table->string('default_ai_model')->default('gemini-2.5-flash');
            $table->text('encrypted_gemini_key')->nullable();
            $table->text('encrypted_openai_key')->nullable();
            $table->string('meta_app_id')->nullable();
            $table->text('encrypted_meta_app_secret')->nullable();
            $table->string('meta_verify_token')->nullable();
            $table->boolean('allow_registration')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('platform_settings');
    }
};
