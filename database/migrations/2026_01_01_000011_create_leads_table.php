<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('leads', function (Blueprint $table) {
            $table->id();
            $table->foreignId('business_id')->constrained('businesses')->cascadeOnDelete();
            $table->foreignId('conversation_id')->unique()->constrained('conversations')->cascadeOnDelete();
            $table->string('name')->nullable();
            $table->string('phone')->nullable();
            $table->string('email')->nullable();
            $table->text('inquiry')->nullable();
            $table->string('channel'); // web, messenger, instagram
            $table->string('status')->default('new'); // new, contacted, qualified, closed
            $table->timestamps();

            $table->index(['business_id', 'status', 'channel']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leads');
    }
};
