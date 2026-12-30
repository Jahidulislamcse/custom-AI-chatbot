<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            if (! Schema::hasColumn('plans', 'max_businesses')) {
                $table->unsignedInteger('max_businesses')->default(2)->after('max_agents');
            }
        });

        Schema::create('tenant_brands', function (Blueprint $table) {
            $table->id();
            $table->foreignId('business_id')->constrained('businesses')->cascadeOnDelete();
            $table->string('name', 150);
            $table->string('description', 500)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('channel_connections', function (Blueprint $table) {
            if (! Schema::hasColumn('channel_connections', 'tenant_brand_id')) {
                $table->foreignId('tenant_brand_id')
                    ->nullable()
                    ->after('business_id')
                    ->constrained('tenant_brands')
                    ->nullOnDelete();
            }
        });

        Schema::table('knowledge_sources', function (Blueprint $table) {
            if (! Schema::hasColumn('knowledge_sources', 'tenant_brand_id')) {
                $table->foreignId('tenant_brand_id')
                    ->nullable()
                    ->after('business_id')
                    ->constrained('tenant_brands')
                    ->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('knowledge_sources', function (Blueprint $table) {
            if (Schema::hasColumn('knowledge_sources', 'tenant_brand_id')) {
                $table->dropConstrainedForeignId('tenant_brand_id');
            }
        });

        Schema::table('channel_connections', function (Blueprint $table) {
            if (Schema::hasColumn('channel_connections', 'tenant_brand_id')) {
                $table->dropConstrainedForeignId('tenant_brand_id');
            }
        });

        Schema::dropIfExists('tenant_brands');

        Schema::table('plans', function (Blueprint $table) {
            if (Schema::hasColumn('plans', 'max_businesses')) {
                $table->dropColumn('max_businesses');
            }
        });
    }
};
