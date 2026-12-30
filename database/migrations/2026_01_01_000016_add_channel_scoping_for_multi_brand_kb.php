<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            if (! Schema::hasColumn('conversations', 'channel_connection_id')) {
                $table->foreignId('channel_connection_id')
                    ->nullable()
                    ->after('channel')
                    ->constrained('channel_connections')
                    ->nullOnDelete();
            }
        });

        Schema::table('knowledge_sources', function (Blueprint $table) {
            if (! Schema::hasColumn('knowledge_sources', 'target_connection_ids')) {
                $table->json('target_connection_ids')->nullable()->after('file_path');
            }
        });
    }

    public function down(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            if (Schema::hasColumn('conversations', 'channel_connection_id')) {
                $table->dropConstrainedForeignId('channel_connection_id');
            }
        });

        Schema::table('knowledge_sources', function (Blueprint $table) {
            if (Schema::hasColumn('knowledge_sources', 'target_connection_ids')) {
                $table->dropColumn('target_connection_ids');
            }
        });
    }
};
