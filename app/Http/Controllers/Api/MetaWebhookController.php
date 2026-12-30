<?php

namespace App\Http\Controllers\Api;

use App\Events\MessageReceived;
use App\Http\Controllers\Controller;
use App\Jobs\ProcessIncomingMessageJob;
use App\Models\ChannelConnection;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\PlatformSetting;
use App\Support\SafeBroadcast;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MetaWebhookController extends Controller
{
    public function verify(Request $request): Response
    {
        $verifyToken = PlatformSetting::first()?->meta_verify_token
            ?: config('services.meta.verify_token');

        $mode = $request->query('hub_mode');
        $token = $request->query('hub_verify_token');
        $challenge = $request->query('hub_challenge');

        if ($mode === 'subscribe' && ! empty($verifyToken) && hash_equals((string) $verifyToken, (string) $token)) {
            return response((string) $challenge, 200);
        }

        return response('Forbidden', 403);
    }

    public function handle(Request $request): JsonResponse
    {
        $object = $request->input('object');
        if ($object === 'whatsapp_business_account') {
            $this->handleWhatsApp($request);
            return response()->json(['status' => 'ok'], 200);
        }

        $channel = match ($object) {
            'page' => 'messenger',
            'instagram' => 'instagram',
            default => null,
        };

        if (! $channel) {
            return response()->json(['status' => 'ignored']);
        }

        foreach ($request->input('entry', []) as $entry) {
            $accountId = (string) ($entry['id'] ?? '');
            if ($accountId === '') {
                continue;
            }

            $connection = ChannelConnection::withoutGlobalScope('business')
                ->where('channel', $channel)
                ->where('external_account_id', $accountId)
                ->where('is_active', true)
                ->first();

            if (! $connection) {
                continue;
            }

            foreach ($entry['messaging'] ?? [] as $event) {
                $msg = $event['message'] ?? null;
                if (! $msg || ! empty($msg['is_echo'])) {
                    continue;
                }

                $senderId = (string) ($event['sender']['id'] ?? '');
                if ($senderId === '' || $senderId === $accountId) {
                    continue;
                }

                $mid = $msg['mid'] ?? null;
                if ($mid && Message::withoutGlobalScope('business')->where('external_message_id', $mid)->exists()) {
                    continue;
                }

                $text = trim((string) ($msg['text'] ?? ''));
                $isUnsupportedMedia = $text === '' && ! empty($msg['attachments']);

                if ($text === '' && ! $isUnsupportedMedia) {
                    continue;
                }

                $conversation = Conversation::withoutGlobalScope('business')->firstOrCreate(
                    [
                        'business_id' => $connection->business_id,
                        'channel' => $channel,
                        'external_user_id' => $senderId,
                    ],
                    [
                        'channel_connection_id' => $connection->id,
                        'status' => 'bot_active',
                        'last_message_at' => now(),
                    ]
                );

                $updates = [
                    'channel_connection_id' => $connection->id,
                    'last_message_at' => now(),
                ];
                if (empty($conversation->customer_name)) {
                    $resolvedName = $this->resolveMetaCustomerName($channel, $senderId, $connection->access_token);
                    if ($resolvedName) {
                        $updates['customer_name'] = $resolvedName;
                    }
                }

                $userMessage = Message::withoutGlobalScope('business')->create([
                    'business_id' => $connection->business_id,
                    'conversation_id' => $conversation->id,
                    'sender_type' => 'user',
                    'content' => $isUnsupportedMedia ? '[Media attachment]' : $text,
                    'external_message_id' => $mid,
                ]);

                $conversation->update($updates);

                SafeBroadcast::send(new MessageReceived($userMessage));

                ProcessIncomingMessageJob::dispatch(
                    $conversation->id,
                    $text,
                    $isUnsupportedMedia,
                );
            }
        }

        return response()->json(['status' => 'ok'], 200);
    }

    private function handleWhatsApp(Request $request): void
    {
        foreach ($request->input('entry', []) as $entry) {
            foreach ($entry['changes'] ?? [] as $change) {
                $value = $change['value'] ?? [];
                $phoneNumberId = (string) ($value['metadata']['phone_number_id'] ?? '');
                if ($phoneNumberId === '') {
                    continue;
                }

                $connection = ChannelConnection::withoutGlobalScope('business')
                    ->where('channel', 'whatsapp')
                    ->where('external_account_id', $phoneNumberId)
                    ->where('is_active', true)
                    ->first();

                if (! $connection) {
                    continue;
                }

                $contactNames = [];
                foreach ($value['contacts'] ?? [] as $contact) {
                    $waId = (string) ($contact['wa_id'] ?? '');
                    $profileName = trim((string) ($contact['profile']['name'] ?? ''));
                    if ($waId !== '' && $profileName !== '') {
                        $contactNames[$waId] = $profileName;
                    }
                }

                foreach ($value['messages'] ?? [] as $msg) {
                    $senderId = (string) ($msg['from'] ?? '');
                    $wamid = $msg['id'] ?? null;

                    if ($senderId === '' || ($wamid && Message::withoutGlobalScope('business')->where('external_message_id', $wamid)->exists())) {
                        continue;
                    }

                    $type = $msg['type'] ?? 'text';
                    $text = trim((string) ($msg['text']['body'] ?? ''));
                    $isUnsupportedMedia = $type !== 'text' || $text === '';

                    $conversation = Conversation::withoutGlobalScope('business')->firstOrCreate(
                        [
                            'business_id' => $connection->business_id,
                            'channel' => 'whatsapp',
                            'external_user_id' => $senderId,
                        ],
                        [
                            'channel_connection_id' => $connection->id,
                            'customer_name' => $contactNames[$senderId] ?? null,
                            'status' => 'bot_active',
                            'last_message_at' => now(),
                        ]
                    );

                    $updates = [
                        'channel_connection_id' => $connection->id,
                        'last_message_at' => now(),
                    ];
                    if (empty($conversation->customer_name) && ! empty($contactNames[$senderId])) {
                        $updates['customer_name'] = $contactNames[$senderId];
                    }

                    $userMessage = Message::withoutGlobalScope('business')->create([
                        'business_id' => $connection->business_id,
                        'conversation_id' => $conversation->id,
                        'sender_type' => 'user',
                        'content' => $isUnsupportedMedia ? "[{$type} attachment]" : $text,
                        'external_message_id' => $wamid,
                    ]);

                    $conversation->update($updates);

                    SafeBroadcast::send(new MessageReceived($userMessage));

                    ProcessIncomingMessageJob::dispatch(
                        $conversation->id,
                        $text,
                        $isUnsupportedMedia,
                    );
                }
            }
        }
    }

    /**
     * Fetch sender display name from Meta Graph API; returns null on failure or missing permissions.
     */
    private function resolveMetaCustomerName(string $channel, string $senderId, ?string $accessToken): ?string
    {
        if (empty($accessToken)) {
            return null;
        }

        try {
            $fields = $channel === 'instagram' ? 'name,username' : 'name,first_name,last_name';
            $response = Http::timeout(5)->get("https://graph.facebook.com/v21.0/{$senderId}", [
                'fields' => $fields,
                'access_token' => $accessToken,
            ]);

            if (! $response->successful()) {
                Log::info('Meta profile lookup skipped/failed', [
                    'channel' => $channel,
                    'sender_id' => $senderId,
                    'status' => $response->status(),
                ]);
                return null;
            }

            $data = $response->json();
            $name = trim((string) ($data['name'] ?? ''));
            if ($name === '') {
                $name = trim(((string) ($data['first_name'] ?? '')).' '.((string) ($data['last_name'] ?? '')));
            }
            if ($name === '' && ! empty($data['username'])) {
                $name = '@'.$data['username'];
            }

            return $name !== '' ? $name : null;
        } catch (\Throwable $e) {
            Log::info('Meta profile lookup exception', [
                'channel' => $channel,
                'sender_id' => $senderId,
                'error' => $e->getMessage(),
            ]);
            return null;
        }
    }
}
