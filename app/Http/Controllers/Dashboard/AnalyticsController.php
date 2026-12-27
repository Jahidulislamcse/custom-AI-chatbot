<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Lead;
use App\Models\Message;
use App\Models\UsageLog;
use Inertia\Inertia;
use Inertia\Response;

class AnalyticsController extends Controller
{
    public function index(): Response
    {
        $totalConversations = Conversation::count();
        $totalMessages = Message::count();
        $totalLeads = Lead::count();
        $totalTokens = (int) UsageLog::sum('total_tokens');
        $totalCost = (float) UsageLog::sum('estimated_cost');

        $byChannel = [
            'web' => Conversation::where('channel', 'web')->count(),
            'messenger' => Conversation::where('channel', 'messenger')->count(),
            'instagram' => Conversation::where('channel', 'instagram')->count(),
            'whatsapp' => Conversation::where('channel', 'whatsapp')->count(),
        ];

        $recentLogs = UsageLog::latest('id')->limit(20)->get([
            'id', 'operation', 'model', 'prompt_tokens', 'completion_tokens', 'total_tokens', 'estimated_cost', 'created_at',
        ]);

        $history = Conversation::withCount('messages')
            ->latest('last_message_at')
            ->limit(25)
            ->get(['id', 'channel', 'external_user_id', 'customer_name', 'status', 'last_message_at']);

        return Inertia::render('Analytics/UsageAnalytics', [
            'stats' => [
                'total_conversations' => $totalConversations,
                'total_messages' => $totalMessages,
                'total_leads' => $totalLeads,
                'total_tokens' => $totalTokens,
                'total_cost' => $totalCost,
            ],
            'byChannel' => $byChannel,
            'recentLogs' => $recentLogs,
            'history' => $history,
        ]);
    }
}
