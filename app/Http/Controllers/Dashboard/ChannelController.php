<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\ChannelConnection;
use App\Models\PlatformSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ChannelController extends Controller
{
    public function index(Request $request): Response
    {
        $business = $request->user()->business;
        $connections = ChannelConnection::orderBy('channel')->get()->map(fn (ChannelConnection $c) => [
            'id' => $c->id,
            'channel' => $c->channel,
            'external_account_id' => $c->external_account_id,
            'account_name' => $c->account_name,
            'is_active' => $c->is_active,
            'has_token' => ! empty($c->access_token),
        ]);

        $platform = PlatformSetting::current();

        return Inertia::render('Channels/ChannelSettings', [
            'widgetKey' => $business?->widget_key,
            'connections' => $connections,
            'webhookUrl' => url('/api/webhooks/meta'),
            'oauthCallbackUrl' => route('channels.meta.callback'),
            'metaOAuthReady' => ! empty($platform->meta_app_id ?: config('services.meta.app_id'))
                && ! empty($platform->encrypted_meta_app_secret ?: config('services.meta.app_secret')),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'channel' => ['required', 'in:messenger,instagram,whatsapp'],
            'external_account_id' => ['required', 'string', 'max:100'],
            'account_name' => ['nullable', 'string', 'max:150'],
            'access_token' => ['required', 'string', 'max:1000'],
        ]);

        ChannelConnection::withoutGlobalScope('business')->updateOrCreate(
            [
                'channel' => $data['channel'],
                'external_account_id' => $data['external_account_id'],
            ],
            [
                'business_id' => $request->user()->business_id,
                'account_name' => $data['account_name'] ?? ucfirst($data['channel']) . ' Account',
                'access_token' => $data['access_token'],
                'is_active' => true,
            ]
        );

        return back()->with('status', ucfirst($data['channel']) . ' connected.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $conn = ChannelConnection::findOrFail($id);

        $data = $request->validate([
            'account_name' => ['nullable', 'string', 'max:150'],
            'access_token' => ['nullable', 'string', 'max:1000'],
        ]);

        $updates = [];
        if (array_key_exists('account_name', $data) && trim((string) $data['account_name']) !== '') {
            $updates['account_name'] = trim((string) $data['account_name']);
        }
        if (! empty($data['access_token'])) {
            $updates['access_token'] = $data['access_token'];
        }

        if ($updates !== []) {
            $conn->update($updates);
        }

        return back()->with('status', 'Channel updated.');
    }

    public function toggle(int $id): RedirectResponse
    {
        $conn = ChannelConnection::findOrFail($id);
        $conn->update(['is_active' => ! $conn->is_active]);

        return back()->with('status', 'Channel status updated.');
    }

    public function destroy(int $id): RedirectResponse
    {
        ChannelConnection::findOrFail($id)->delete();

        return back()->with('status', 'Channel disconnected.');
    }
}
