<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\ChannelConnection;
use App\Models\Conversation;
use App\Models\PlatformSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class Phase7HardeningAndOAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_one_click_meta_oauth_connects_messenger_and_instagram(): void
    {
        PlatformSetting::create([
            'platform_name' => 'ChatBot SaaS',
            'meta_app_id' => '1631057634957956',
            'encrypted_meta_app_secret' => 'secret_123',
            'meta_verify_token' => 'verify_123',
        ]);

        $business = Business::create(['name' => 'OAuth Biz']);
        $user = User::factory()->create([
            'business_id' => $business->id,
            'role' => 'tenant_admin',
        ]);

        // 1. Redirect to Facebook OAuth
        $redirectRes = $this->actingAs($user)->get('/channels/meta/redirect');
        $redirectRes->assertRedirect();
        $location = $redirectRes->headers->get('Location');
        $this->assertStringContainsString('facebook.com/v21.0/dialog/oauth', $location);

        parse_str((string) parse_url($location, PHP_URL_QUERY), $params);
        $state = $params['state'] ?? '';
        $this->assertNotEmpty($state);

        // 2. Callback exchanges code, saves Messenger + linked Instagram, subscribes webhook
        Http::fake([
            'https://graph.facebook.com/v21.0/oauth/access_token*' => Http::response([
                'access_token' => 'USER_OAUTH_TOKEN',
            ], 200),
            'https://graph.facebook.com/v21.0/me/accounts*' => Http::response([
                'data' => [
                    [
                        'id' => 'PAGE_999',
                        'name' => 'Easy Shop Page',
                        'access_token' => 'PAGE_TOKEN_999',
                        'instagram_business_account' => [
                            'id' => 'IG_888',
                            'username' => 'easyshop_ig',
                        ],
                    ],
                ],
            ], 200),
            'https://graph.facebook.com/v21.0/PAGE_999/subscribed_apps*' => Http::response([
                'success' => true,
            ], 200),
        ]);

        $this->actingAs($user)
            ->get('/channels/meta/callback?code=AUTH_CODE_1&state=' . urlencode($state))
            ->assertRedirect(route('channels.index'))
            ->assertSessionHas('status');

        $this->assertDatabaseHas('channel_connections', [
            'business_id' => $business->id,
            'channel' => 'messenger',
            'external_account_id' => 'PAGE_999',
            'account_name' => 'Easy Shop Page',
            'is_active' => true,
        ]);

        $this->assertDatabaseHas('channel_connections', [
            'business_id' => $business->id,
            'channel' => 'instagram',
            'external_account_id' => 'IG_888',
            'account_name' => '@easyshop_ig',
            'is_active' => true,
        ]);
    }

    public function test_channel_can_be_updated_and_inbox_reply_handles_meta_error_gracefully(): void
    {
        $business = Business::create(['name' => 'Reply Biz']);
        $user = User::factory()->create([
            'business_id' => $business->id,
            'role' => 'tenant_admin',
        ]);

        $conn = ChannelConnection::create([
            'business_id' => $business->id,
            'channel' => 'messenger',
            'external_account_id' => 'PAGE_111',
            'account_name' => 'Old Name',
            'access_token' => 'OLD_TOKEN',
            'is_active' => true,
        ]);

        $this->actingAs($user)
            ->put("/channels/{$conn->id}", [
                'account_name' => 'Updated Page Name',
                'access_token' => 'NEW_TOKEN',
            ])
            ->assertRedirect();

        $conn->refresh();
        $this->assertSame('Updated Page Name', $conn->account_name);
        $this->assertSame('NEW_TOKEN', $conn->access_token);

        $conv = Conversation::create([
            'business_id' => $business->id,
            'channel' => 'messenger',
            'external_user_id' => 'PSID_EXPIRED',
            'status' => 'bot_active',
        ]);

        Http::fake([
            'https://graph.facebook.com/*' => Http::response([
                'error' => ['message' => '(#10) This message is being sent outside the allowed window.'],
            ], 400),
        ]);

        $this->actingAs($user)
            ->post("/inbox/{$conv->id}/reply", ['message' => 'Hello again'])
            ->assertRedirect()
            ->assertSessionHas('error');

        $this->assertDatabaseHas('messages', [
            'conversation_id' => $conv->id,
            'sender_type' => 'agent',
            'content' => 'Hello again',
        ]);
    }

    public function test_one_click_whatsapp_oauth_connects_business_phone_number(): void
    {
        PlatformSetting::create([
            'platform_name' => 'ChatBot SaaS',
            'meta_app_id' => '1631057634957956',
            'encrypted_meta_app_secret' => 'secret_123',
        ]);

        $business = Business::create(['name' => 'WA Biz']);
        $user = User::factory()->create([
            'business_id' => $business->id,
            'role' => 'tenant_admin',
        ]);

        $redirectRes = $this->actingAs($user)->get('/channels/meta/redirect?channel=whatsapp');
        $redirectRes->assertRedirect();
        $location = $redirectRes->headers->get('Location');
        $this->assertStringContainsString('whatsapp_business_messaging', $location);

        parse_str((string) parse_url($location, PHP_URL_QUERY), $params);
        $state = $params['state'] ?? '';

        Http::fake([
            'https://graph.facebook.com/v21.0/oauth/access_token*' => Http::response(['access_token' => 'WA_USER_TOKEN'], 200),
            'https://graph.facebook.com/v21.0/me/businesses*' => Http::response(['data' => [['id' => 'BIZ_1', 'name' => 'WA Biz']]], 200),
            'https://graph.facebook.com/v21.0/BIZ_1/owned_whatsapp_business_accounts*' => Http::response(['data' => [['id' => 'WABA_1', 'name' => 'Main WABA']]], 200),
            'https://graph.facebook.com/v21.0/WABA_1/subscribed_apps*' => Http::response(['success' => true], 200),
            'https://graph.facebook.com/v21.0/WABA_1/phone_numbers*' => Http::response([
                'data' => [['id' => 'PHONE_ID_777', 'display_phone_number' => '+880 1700-000000', 'verified_name' => 'Demo Shop WA']],
            ], 200),
        ]);

        $this->actingAs($user)
            ->get('/channels/meta/callback?code=WA_CODE&state=' . urlencode($state))
            ->assertRedirect(route('channels.index'))
            ->assertSessionHas('status');

        $this->assertDatabaseHas('channel_connections', [
            'business_id' => $business->id,
            'channel' => 'whatsapp',
            'external_account_id' => 'PHONE_ID_777',
            'account_name' => 'Demo Shop WA (+880 1700-000000)',
            'is_active' => true,
        ]);
    }
}
