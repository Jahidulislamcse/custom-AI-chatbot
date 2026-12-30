import { Head, Link } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

export default function UsageAnalytics({ stats = {}, byChannel = {}, recentLogs = [], history = [] }) {
    const cards = [
        { label: 'Conversations', value: stats.total_conversations || 0, accent: 'text-sky-700', bar: 'border-t-4 border-t-sky-500' },
        { label: 'Total Messages', value: stats.total_messages || 0, accent: 'text-blue-700', bar: 'border-t-4 border-t-blue-500' },
        { label: 'Leads Captured', value: stats.total_leads || 0, accent: 'text-emerald-700', bar: 'border-t-4 border-t-emerald-500' },
        { label: 'Total Tokens', value: (stats.total_tokens || 0).toLocaleString(), accent: 'text-amber-700', bar: 'border-t-4 border-t-amber-500' },
        { label: 'Est. Cost (USD)', value: `$${Number(stats.total_cost || 0).toFixed(4)}`, accent: 'text-rose-700', bar: 'border-t-4 border-t-rose-500' },
    ];

    return (
        <AppShell title="Analytics & Conversation History" subtitle="Token consumption, estimated AI costs & chat history archive">
            <Head title="Analytics & Logs" />

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
                {cards.map((c) => (
                    <div key={c.label} className={`card-3d-hover p-4 ${c.bar}`}>
                        <div className="text-xs font-extrabold uppercase text-slate-500">{c.label}</div>
                        <div className={`text-2xl font-black mt-1 ${c.accent}`}>{c.value}</div>
                    </div>
                ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
                {/* Conversation History */}
                <div className="card-3d overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 font-extrabold text-sm text-slate-900">
                        Recent Conversation History
                    </div>
                    <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                        {history.length === 0 ? (
                            <p className="p-6 text-sm text-slate-500">No conversations recorded yet.</p>
                        ) : (
                            history.map((h) => (
                                <Link
                                    key={h.id}
                                    href={route('inbox.index', { conversation_id: h.id })}
                                    className="flex items-center justify-between px-5 py-3 hover:bg-sky-50/50 text-xs"
                                >
                                    <div>
                                        <span className="font-extrabold text-slate-900">{h.customer_name || h.external_user_id}</span>
                                        <span className="ml-2 uppercase font-bold text-indigo-600">{h.channel}</span>
                                    </div>
                                    <span className="text-slate-500 font-semibold">{h.messages_count} msgs • {h.status}</span>
                                </Link>
                            ))
                        )}
                    </div>
                </div>

                {/* Recent AI Token Usage Logs */}
                <div className="card-3d overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 font-extrabold text-sm text-slate-900">
                        AI Token Usage Logs
                    </div>
                    <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                        {recentLogs.length === 0 ? (
                            <p className="p-6 text-sm text-slate-500">No AI usage logs yet.</p>
                        ) : (
                            recentLogs.map((u) => (
                                <div key={u.id} className="flex items-center justify-between px-5 py-3 text-xs">
                                    <div>
                                        <span className="font-bold text-slate-900">{u.model}</span>
                                        <span className="ml-2 uppercase text-sky-700 font-semibold">{u.operation}</span>
                                    </div>
                                    <span className="font-mono text-slate-700">{u.total_tokens} tok (${Number(u.estimated_cost).toFixed(5)})</span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </AppShell>
    );
}
