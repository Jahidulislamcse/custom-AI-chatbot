import { useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

const STAGE_META = {
    new: { label: 'New', dot: 'bg-indigo-600', bar: 'bg-indigo-600' },
    contacted: { label: 'Contacted', dot: 'bg-sky-500', bar: 'bg-sky-500' },
    qualified: { label: 'Qualified', dot: 'bg-emerald-500', bar: 'bg-emerald-500' },
    closed: { label: 'Closed', dot: 'bg-slate-400', bar: 'bg-slate-400' },
};

const SOURCE_DOT = {
    whatsapp: 'bg-emerald-500',
    messenger: 'bg-[#0084ff]',
    instagram: 'bg-pink-500',
    web: 'bg-indigo-500',
};

export default function OverviewDashboard({
    range = 'today',
    rangeLabel = 'Today',
    onboarding = {},
    messaging = {},
    leadPerformance = {},
    hourly = [],
    stats = {},
}) {
    const { quota } = usePage().props;
    const [hideOnboarding, setHideOnboarding] = useState(false);
    const [bucketSize, setBucketSize] = useState(1);

    const steps = [
        {
            title: 'Step 1: Connect a channel',
            desc: 'Link Website Widget, Facebook Messenger, Instagram DM, or WhatsApp Business.',
            done: !!onboarding.has_channel,
            href: route('channels.index'),
        },
        {
            title: 'Step 2: Configure your AI Assistant',
            desc: 'Set your AI provider, system prompt, and lead-capture instructions.',
            done: !!onboarding.has_ai,
            href: route('settings.index'),
        },
        {
            title: 'Step 3: Teach it your products & FAQs',
            desc: 'Upload FAQs, text, or PDFs into your Knowledge Base for RAG answers.',
            done: !!onboarding.has_kb,
            href: route('kb.index'),
        },
        {
            title: 'Finish: Start receiving live chats',
            desc: 'Monitor customer conversations and take over anytime in Live Inbox.',
            done: !!onboarding.has_chats,
            href: route('inbox.index'),
        },
    ];

    const completedSteps = steps.filter((s) => s.done).length;
    const nextStep = steps.find((s) => !s.done) || steps[steps.length - 1];

    const switchRange = (next) => {
        router.get(route('dashboard'), { range: next }, { preserveState: true, preserveScroll: true });
    };

    const byChannel = messaging.by_channel || [];
    const totalChatsNew = byChannel.reduce((acc, r) => acc + (r.new_chats || 0), 0);

    const leadTotal = Math.max(0, leadPerformance.total || 0);
    const stageCounts = leadPerformance.by_stage || {};
    const sourceRows = leadPerformance.by_source || [];

    const bucketedHourly = useMemo(() => {
        if (bucketSize === 1) return hourly;
        const out = [];
        for (let i = 0; i < hourly.length; i += bucketSize) {
            const slice = hourly.slice(i, i + bucketSize);
            out.push({
                hour: slice[0]?.hour || '',
                inbound: slice.reduce((a, b) => a + b.inbound, 0),
                outbound: slice.reduce((a, b) => a + b.outbound, 0),
                leads: slice.reduce((a, b) => a + b.leads, 0),
            });
        }
        return out;
    }, [hourly, bucketSize]);

    const maxMsgBar = Math.max(1, ...bucketedHourly.map((h) => Math.max(h.inbound, h.outbound)));
    const maxLeadBar = Math.max(1, ...bucketedHourly.map((h) => h.leads));

    return (
        <AppShell title="Dashboard" subtitle="Your messaging overview, lead stage performance & hourly activity">
            <Head title="Dashboard" />

            {/* Top Action Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { id: 'today', label: 'Today' },
                        { id: '7d', label: 'Last 7 Days' },
                        { id: '30d', label: 'Last 30 Days' },
                        { id: 'all', label: 'All Time' },
                    ].map((r) => (
                        <button
                            key={r.id}
                            type="button"
                            onClick={() => switchRange(r.id)}
                            className={`px-3.5 py-1.5 text-xs ${range === r.id ? 'btn-3d' : 'btn-3d-secondary'}`}
                        >
                            {r.label}
                        </button>
                    ))}
                    <span className="text-xs text-slate-500 font-medium ml-1">{rangeLabel}</span>
                </div>
                {quota && (
                    <div className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-900 text-white">
                        {quota.plan_name}: <span className="text-sky-400">{quota.used} / {quota.limit}</span> AI replies ({quota.pct}%)
                    </div>
                )}
            </div>

            {/* 1. Getting Started Onboarding Card */}
            <div className="card-3d p-5 mb-6">
                <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-black">✓</span>
                        <h2 className="text-base font-extrabold text-slate-900">Getting Started</h2>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-xs font-extrabold text-slate-700">{completedSteps}/{steps.length}</span>
                        <button
                            type="button"
                            onClick={() => setHideOnboarding((v) => !v)}
                            className="text-xs font-bold text-slate-500 hover:text-slate-800"
                        >
                            {hideOnboarding ? 'Show' : 'Hide'}
                        </button>
                    </div>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden mb-4">
                    <div
                        className="h-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${Math.round((completedSteps / steps.length) * 100)}%` }}
                    />
                </div>

                {!hideOnboarding && (
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-3 flex-1 min-w-[260px]">
                            {steps.map((s) => (
                                <Link key={s.title} href={s.href} className="flex items-start gap-3 group">
                                    <span
                                        className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${
                                            s.done
                                                ? 'bg-emerald-600 text-white'
                                                : 'border-2 border-emerald-500 text-emerald-600 bg-white'
                                        }`}
                                    >
                                        {s.done ? '✓' : ''}
                                    </span>
                                    <div>
                                        <div className={`text-xs font-extrabold group-hover:text-indigo-700 ${s.done ? 'text-slate-800' : 'text-slate-900'}`}>
                                            {s.title}
                                        </div>
                                        <div className="text-[11px] text-slate-500">{s.desc}</div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                        <Link href={nextStep.href} className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold shadow-sm transition">
                            Start →
                        </Link>
                    </div>
                )}
            </div>

            {/* 2. Messaging Overview (Live) */}
            <div className="card-3d overflow-hidden mb-6">
                <div className="px-5 py-3.5 bg-emerald-50/70 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center text-xs font-black">M</span>
                        <h2 className="text-sm font-extrabold text-slate-900">Messaging Overview</h2>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200">
                            ● Live
                        </span>
                    </div>
                    <span className="text-xs text-slate-500">Showing data: {rangeLabel}</span>
                </div>

                <div className="p-5 space-y-5">
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-start justify-between">
                            <div>
                                <div className="text-xs font-bold text-slate-500">Messages received</div>
                                <div className="text-2xl font-black text-slate-900 mt-1">{messaging.received ?? 0}</div>
                                <div className="text-[11px] text-slate-500 mt-0.5">from {messaging.customers ?? 0} customers</div>
                            </div>
                            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center text-xs font-black">↙</span>
                        </div>
                        <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-start justify-between">
                            <div>
                                <div className="text-xs font-bold text-slate-500">Customers who wrote</div>
                                <div className="text-2xl font-black text-slate-900 mt-1">{messaging.customers ?? 0}</div>
                                <div className="text-[11px] text-slate-500 mt-0.5">each person counted once</div>
                            </div>
                            <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center text-xs font-black">👤</span>
                        </div>
                        <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-start justify-between">
                            <div>
                                <div className="text-xs font-bold text-slate-500">Messages sent</div>
                                <div className="text-2xl font-black text-slate-900 mt-1">{messaging.sent ?? 0}</div>
                                <div className="text-[11px] text-slate-500 mt-0.5">AI &amp; human replies</div>
                            </div>
                            <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center text-xs font-black">↗</span>
                        </div>
                        <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-start justify-between">
                            <div>
                                <div className="text-xs font-bold text-slate-500">Human handovers</div>
                                <div className="text-2xl font-black text-amber-700 mt-1">{messaging.handovers ?? 0}</div>
                                <div className="text-[11px] text-slate-500 mt-0.5">active agent takeovers</div>
                            </div>
                            <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center text-xs font-black">⚡</span>
                        </div>
                    </div>

                    {/* By Channel Table */}
                    <div>
                        <div className="text-xs font-extrabold text-slate-700 mb-2">By channel</div>
                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                                    <tr>
                                        <th className="px-4 py-2.5">Channel</th>
                                        <th className="px-4 py-2.5 text-right">Received</th>
                                        <th className="px-4 py-2.5 text-right">Customers</th>
                                        <th className="px-4 py-2.5 text-right">Sent</th>
                                        <th className="px-4 py-2.5 text-right">New chats</th>
                                        <th className="px-4 py-2.5 text-right">Handovers</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {byChannel.map((row) => (
                                        <tr key={row.channel} className="hover:bg-slate-50/70">
                                            <td className="px-4 py-2.5">
                                                <div className="font-bold text-slate-900">{row.label}</div>
                                                <div className="text-[11px] text-slate-500">{row.platform}</div>
                                            </td>
                                            <td className="px-4 py-2.5 text-right font-semibold">{row.received}</td>
                                            <td className="px-4 py-2.5 text-right font-semibold">{row.customers}</td>
                                            <td className="px-4 py-2.5 text-right font-bold">{row.sent}</td>
                                            <td className="px-4 py-2.5 text-right font-semibold">{row.new_chats}</td>
                                            <td className="px-4 py-2.5 text-right font-semibold text-amber-700">{row.handovers}</td>
                                        </tr>
                                    ))}
                                    <tr className="bg-slate-50 font-extrabold text-slate-900">
                                        <td className="px-4 py-2.5">Total</td>
                                        <td className="px-4 py-2.5 text-right">{messaging.received ?? 0}</td>
                                        <td className="px-4 py-2.5 text-right">{messaging.customers ?? 0}</td>
                                        <td className="px-4 py-2.5 text-right">{messaging.sent ?? 0}</td>
                                        <td className="px-4 py-2.5 text-right">{totalChatsNew}</td>
                                        <td className="px-4 py-2.5 text-right text-amber-700">{messaging.handovers ?? 0}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            {/* 3. Lead Stage Performance */}
            <div className="card-3d overflow-hidden mb-6">
                <div className="px-5 py-3.5 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center text-xs font-black">L</span>
                        <h2 className="text-sm font-extrabold text-slate-900">Lead stage performance</h2>
                    </div>
                    <Link href={route('leads.index')} className="text-xs font-bold text-indigo-600 hover:underline">
                        Open Lead CRM →
                    </Link>
                </div>

                <div className="p-5 grid lg:grid-cols-2 gap-5">
                    {/* Leads by stage */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-slate-900">Leads by stage</span>
                            <span className="text-xs font-extrabold text-slate-700">{leadTotal} All</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
                            {Object.entries(STAGE_META).map(([key, meta]) => {
                                const count = stageCounts[key] || 0;
                                const pct = leadTotal > 0 ? (count / leadTotal) * 100 : 0;
                                return pct > 0 ? <div key={key} className={meta.bar} style={{ width: `${pct}%` }} /> : null;
                            })}
                        </div>
                        <div className="space-y-1.5">
                            {Object.entries(STAGE_META).map(([key, meta]) => {
                                const count = stageCounts[key] || 0;
                                const pct = leadTotal > 0 ? Math.round((count / leadTotal) * 100) : 0;
                                return (
                                    <div key={key} className="flex items-center justify-between text-xs">
                                        <span className="flex items-center gap-2 text-slate-700 font-medium">
                                            <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                                            {meta.label}
                                        </span>
                                        <span className="font-bold text-slate-900">
                                            {count} <span className="text-slate-400 font-normal ml-1">{pct}%</span>
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Leads by source */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-slate-900">Leads by source</span>
                            <span className="text-xs font-extrabold text-slate-700">{leadTotal} 100%</span>
                        </div>
                        <div className="space-y-2 pt-1">
                            {sourceRows.map((s) => {
                                const pct = leadTotal > 0 ? Math.round((s.count / leadTotal) * 100) : 0;
                                return (
                                    <div key={s.channel} className="flex items-center justify-between text-xs">
                                        <span className="flex items-center gap-2 text-slate-700 font-medium">
                                            <span className={`w-2 h-2 rounded-full ${SOURCE_DOT[s.channel] || 'bg-slate-400'}`} />
                                            {s.label}
                                        </span>
                                        <span className="font-bold text-slate-900">
                                            {s.count} <span className="text-slate-400 font-normal ml-1">{pct}%</span>
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* 4. Hourly Activity */}
            <div className="card-3d overflow-hidden">
                <div className="px-5 py-3.5 bg-emerald-50/70 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center text-xs font-black">H</span>
                        <div>
                            <h2 className="text-sm font-extrabold text-slate-900 inline mr-2">Hourly Activity</h2>
                            <span className="text-xs text-slate-500">
                                {messaging.received ?? 0} in · {messaging.sent ?? 0} out · {leadTotal} leads
                            </span>
                        </div>
                    </div>
                    <div className="flex gap-1 bg-white p-1 rounded-xl border border-slate-200">
                        {[1, 2, 3, 6].map((b) => (
                            <button
                                key={b}
                                type="button"
                                onClick={() => setBucketSize(b)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                                    bucketSize === b ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                {b}h
                            </button>
                        ))}
                    </div>
                </div>

                <div className="p-5 grid lg:grid-cols-2 gap-6">
                    {/* Messages Hourly */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-extrabold text-slate-800">Messages</span>
                            <div className="flex gap-3 text-[11px] font-bold text-slate-600">
                                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />Inbound</span>
                                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />Outbound</span>
                            </div>
                        </div>
                        <div className="grid gap-1 items-end h-36 pt-2 border-b border-slate-200" style={{ gridTemplateColumns: `repeat(${bucketedHourly.length}, minmax(0, 1fr))` }}>
                            {bucketedHourly.map((h) => (
                                <div key={h.hour} className="flex flex-col items-center justify-end h-full gap-0.5" title={`${h.hour}: ${h.inbound} in, ${h.outbound} out`}>
                                    <div className="w-full flex items-end justify-center gap-0.5 h-full">
                                        <div className="w-1.5 bg-sky-500 rounded-t" style={{ height: `${h.inbound ? Math.max(8, Math.round((h.inbound / maxMsgBar) * 100)) : 2}%` }} />
                                        <div className="w-1.5 bg-emerald-500 rounded-t" style={{ height: `${h.outbound ? Math.max(8, Math.round((h.outbound / maxMsgBar) * 100)) : 2}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                            <span>00:00</span>
                            <span>06:00</span>
                            <span>12:00</span>
                            <span>18:00</span>
                            <span>23:00</span>
                        </div>
                    </div>

                    {/* Leads Hourly */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-extrabold text-slate-800">Leads Captured</span>
                            <span className="flex items-center gap-1 text-[11px] font-bold text-slate-600">
                                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />New leads
                            </span>
                        </div>
                        <div className="grid gap-1 items-end h-36 pt-2 border-b border-slate-200" style={{ gridTemplateColumns: `repeat(${bucketedHourly.length}, minmax(0, 1fr))` }}>
                            {bucketedHourly.map((h) => (
                                <div key={h.hour} className="flex flex-col items-center justify-end h-full" title={`${h.hour}: ${h.leads} leads`}>
                                    <div className="w-2 bg-amber-500 rounded-t" style={{ height: `${h.leads ? Math.max(8, Math.round((h.leads / maxLeadBar) * 100)) : 2}%` }} />
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                            <span>00:00</span>
                            <span>06:00</span>
                            <span>12:00</span>
                            <span>18:00</span>
                            <span>23:00</span>
                        </div>
                    </div>
                </div>
            </div>
        </AppShell>
    );
}
