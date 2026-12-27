<?php

namespace App\Events;

use App\Models\TenantNotification;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class TenantNotificationBroadcasted implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public TenantNotification $notification)
    {
    }

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel("business.{$this->notification->business_id}.notifications"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'tenant.notification';
    }

    public function broadcastWith(): array
    {
        return [
            'id' => $this->notification->id,
            'type' => $this->notification->type,
            'title' => $this->notification->title,
            'body' => $this->notification->body,
            'action_url' => $this->notification->action_url,
            'read_at' => $this->notification->read_at,
            'created_at' => $this->notification->created_at?->toISOString(),
        ];
    }
}
