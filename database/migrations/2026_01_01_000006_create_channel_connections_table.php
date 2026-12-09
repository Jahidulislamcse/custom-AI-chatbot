<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('channel_connections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('business_id')->constrained('businesses')->cascadeOnDelete();
            $table->string('channel'); // messenger, instagram
            $table->string('external_account_id');
            $table->string('account_name')->nullable();
            $table->text('access_token'); // encrypted via Eloquent cast
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['channel', 'external_account_id']);
            $table->index('business_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('channel_connections');
    }
};
