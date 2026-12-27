<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\ChannelConnection;
use App\Models\PlatformSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class MetaOAuthController extends Controller
{
    public function redirect(Request $request): RedirectResponse
    {
        $settings = PlatformSetting::current();
        $appId = $settings->meta_app_id ?: config('services.meta.app_id');
        $appSecret = $settings->encrypted_meta_app_secret ?: config('services.meta.app_secret');

        if (empty($appId) || empty($appSecret)) {
            return redirect()->route('channels.index')
                ->with('error', 'Meta App ID & App Secret must be configured in Super Admin Platform Settings first.');
        }

        $channel = in_array($request->query('channel'), ['messenger', 'instagram', 'whatsapp'], true)
            ? (string) $request->query('channel')
            : 'messenger';

        $scope = match ($channel) {
            'whatsapp' => 'whatsapp_business_management,whatsapp_business_messaging,business_management',
            'instagram' => 'pages_show_list,pages_manage_metadata,instagram_basic,instagram_manage_messages,business_management',
            default => 'pages_show_list,pages_messaging,pages_manage_metadata,business_management',
        };

        $state = Str::random(40);
        $request->session()->put('meta_oauth_state', $state);
        $request->session()->put('meta_oauth_business_id', $request->user()->business_id);
        $request->session()->put('meta_oauth_channel', $channel);

        $query = http_build_query([
            'client_id' => $appId,
            'redirect_uri' => route('channels.meta.callback'),
            'state' => $state,
            'scope' => $scope,
            'response_type' => 'code',
        ]);

        return redirect()->away('https://www.facebook.com/v21.0/dialog/oauth?' . $query);
    }

    public function callback(Request $request): RedirectResponse
    {
        $expectedState = $request->session()->pull('meta_oauth_state');
        $businessId = $request->session()->pull('meta_oauth_business_id') ?: $request->user()->business_id;
        $channel = $request->session()->pull('meta_oauth_channel', 'messenger');

        if ($request->filled('error')) {
            return redirect()->route('channels.index')
                ->with('error', 'Meta authorization was cancelled: ' . ($request->query('error_description') ?: $request->query('error')));
        }

        if (empty($expectedState) || ! hash_equals((string) $expectedState, (string) $request->query('state'))) {
            return redirect()->route('channels.index')
                ->with('error', 'Invalid OAuth state. Please try connecting again.');
        }

        $code = (string) $request->query('code', '');
        if ($code === '') {
            return redirect()->route('channels.index')
                ->with('error', 'Missing authorization code from Meta.');
        }

        $settings = PlatformSetting::current();
        $appId = $settings->meta_app_id ?: config('services.meta.app_id');
        $appSecret = $settings->encrypted_meta_app_secret ?: config('services.meta.app_secret');

        try {
            $tokenRes = Http::timeout(15)->get('https://graph.facebook.com/v21.0/oauth/access_token', [
                'client_id' => $appId,
                'redirect_uri' => route('channels.meta.callback'),
                'client_secret' => $appSecret,
                'code' => $code,
            ]);

            if (! $tokenRes->successful()) {
                return redirect()->route('channels.index')
                    ->with('error', 'Failed to exchange Meta code for access token.');
            }

            $userToken = (string) ($tokenRes->json('access_token') ?? '');
            if ($userToken === '') {
                return redirect()->route('channels.index')
                    ->with('error', 'Meta did not return an access token.');
            }

            if ($channel === 'whatsapp') {
                return $this->connectWhatsAppAccounts($userToken, $businessId);
            }

            $pagesRes = Http::timeout(15)->get('https://graph.facebook.com/v21.0/me/accounts', [
                'fields' => 'id,name,access_token,instagram_business_account{id,username}',
                'access_token' => $userToken,
            ]);

            if (! $pagesRes->successful()) {
                return redirect()->route('channels.index')
                    ->with('error', 'Could not fetch your Facebook Pages.');
            }

            $pages = $pagesRes->json('data') ?? [];
            $connectedCount = 0;

            foreach ($pages as $page) {
                $pageId = (string) ($page['id'] ?? '');
                $pageToken = (string) ($page['access_token'] ?? '');
                $pageName = (string) ($page['name'] ?? 'Facebook Page');

                if ($pageId === '' || $pageToken === '') {
                    continue;
                }

                ChannelConnection::withoutGlobalScope('business')->updateOrCreate(
                    [
                        'channel' => 'messenger',
                        'external_account_id' => $pageId,
                    ],
                    [
                        'business_id' => $businessId,
                        'account_name' => $pageName,
                        'access_token' => $pageToken,
                        'is_active' => true,
                    ]
                );
                $connectedCount++;

                try {
                    Http::timeout(10)->post("https://graph.facebook.com/v21.0/{$pageId}/subscribed_apps", [
                        'subscribed_fields' => 'messages,messaging_postbacks',
                        'access_token' => $pageToken,
                    ]);
                } catch (\Throwable $e) {
                    Log::warning('Page webhook auto-subscribe failed', ['page_id' => $pageId, 'error' => $e->getMessage()]);
                }

                $ig = $page['instagram_business_account'] ?? null;
                if (! empty($ig['id'])) {
                    ChannelConnection::withoutGlobalScope('business')->updateOrCreate(
                        [
                            'channel' => 'instagram',
                            'external_account_id' => (string) $ig['id'],
                        ],
                        [
                            'business_id' => $businessId,
                            'account_name' => ! empty($ig['username']) ? '@' . $ig['username'] : $pageName . ' (IG)',
                            'access_token' => $pageToken,
                            'is_active' => true,
                        ]
                    );
                    $connectedCount++;
                }
            }

            if ($connectedCount === 0) {
                return redirect()->route('channels.index')
                    ->with('error', 'No Facebook Pages or linked Instagram accounts were found on your account.');
            }

            return redirect()->route('channels.index')
                ->with('status', "Connected {$connectedCount} channel(s) automatically via Meta!");
        } catch (\Throwable $e) {
            Log::error('Meta OAuth callback failed', ['error' => $e->getMessage()]);
            return redirect()->route('channels.index')
                ->with('error', 'Meta OAuth error: ' . $e->getMessage());
        }
    }

    private function connectWhatsAppAccounts(string $userToken, int $businessId): RedirectResponse
    {
        $bizRes = Http::timeout(15)->get('https://graph.facebook.com/v21.0/me/businesses', [
            'fields' => 'id,name',
            'access_token' => $userToken,
        ]);

        if (! $bizRes->successful()) {
            return redirect()->route('channels.index')
                ->with('error', 'Could not fetch WhatsApp Business accounts. Ensure WhatsApp use case permissions are enabled.');
        }

        $connectedCount = 0;

        foreach ($bizRes->json('data') ?? [] as $biz) {
            $bizId = (string) ($biz['id'] ?? '');
            if ($bizId === '') {
                continue;
            }

            $wabaRes = Http::timeout(15)->get("https://graph.facebook.com/v21.0/{$bizId}/owned_whatsapp_business_accounts", [
                'fields' => 'id,name',
                'access_token' => $userToken,
            ]);

            if (! $wabaRes->successful()) {
                continue;
            }

            foreach ($wabaRes->json('data') ?? [] as $waba) {
                $wabaId = (string) ($waba['id'] ?? '');
                if ($wabaId === '') {
                    continue;
                }

                try {
                    Http::timeout(10)->post("https://graph.facebook.com/v21.0/{$wabaId}/subscribed_apps", [
                        'access_token' => $userToken,
                    ]);
                } catch (\Throwable $e) {
                    Log::warning('WABA webhook auto-subscribe failed', ['waba_id' => $wabaId, 'error' => $e->getMessage()]);
                }

                $phonesRes = Http::timeout(15)->get("https://graph.facebook.com/v21.0/{$wabaId}/phone_numbers", [
                    'fields' => 'id,display_phone_number,verified_name',
                    'access_token' => $userToken,
                ]);

                if (! $phonesRes->successful()) {
                    continue;
                }

                foreach ($phonesRes->json('data') ?? [] as $phone) {
                    $phoneId = (string) ($phone['id'] ?? '');
                    if ($phoneId === '') {
                        continue;
                    }

                    $label = trim((string) ($phone['verified_name'] ?? $waba['name'] ?? 'WhatsApp'));
                    if (! empty($phone['display_phone_number'])) {
                        $label .= ' (' . $phone['display_phone_number'] . ')';
                    }

                    ChannelConnection::withoutGlobalScope('business')->updateOrCreate(
                        [
                            'channel' => 'whatsapp',
                            'external_account_id' => $phoneId,
                        ],
                        [
                            'business_id' => $businessId,
                            'account_name' => $label,
                            'access_token' => $userToken,
                            'is_active' => true,
                        ]
                    );
                    $connectedCount++;
                }
            }
        }

        if ($connectedCount === 0) {
            return redirect()->route('channels.index')
                ->with('error', 'No WhatsApp Business phone numbers were found. You can also connect Meta\'s Test Number via Manual / WhatsApp Setup below.');
        }

        return redirect()->route('channels.index')
            ->with('status', "Connected {$connectedCount} WhatsApp Business number(s) automatically!");
    }
}
