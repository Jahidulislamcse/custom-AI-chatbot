<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('platform_settings', function (Blueprint $table) {
            $table->string('logo_path')->nullable()->after('platform_name');
            $table->string('favicon_path')->nullable()->after('logo_path');
            $table->json('sliders_json')->nullable()->after('favicon_path');
            $table->string('support_email')->nullable()->after('sliders_json');
            $table->string('support_phone')->nullable()->after('support_email');
            $table->string('footer_text')->nullable()->after('support_phone');
            $table->boolean('maintenance_mode')->default(false)->after('allow_registration');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_active')->default(true)->after('role');
            $table->string('avatar_path')->nullable()->after('is_active');
        });

        Schema::table('plans', function (Blueprint $table) {
            $table->string('description')->nullable()->after('slug');
            $table->json('features_json')->nullable()->after('max_agents');
            $table->boolean('is_popular')->default(false)->after('is_active');
        });

        Schema::table('business_settings', function (Blueprint $table) {
            $table->string('bot_avatar_path')->nullable()->after('widget_color');
            $table->json('quick_replies_json')->nullable()->after('bot_avatar_path');
            $table->text('offline_message')->nullable()->after('fallback_message');
        });
    }

    public function down(): void
    {
        Schema::table('platform_settings', function (Blueprint $table) {
            $table->dropColumn([
                'logo_path',
                'favicon_path',
                'sliders_json',
                'support_email',
                'support_phone',
                'footer_text',
                'maintenance_mode',
            ]);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['is_active', 'avatar_path']);
        });

        Schema::table('plans', function (Blueprint $table) {
            $table->dropColumn(['description', 'features_json', 'is_popular']);
        });

        Schema::table('business_settings', function (Blueprint $table) {
            $table->dropColumn(['bot_avatar_path', 'quick_replies_json', 'offline_message']);
        });
    }
};
