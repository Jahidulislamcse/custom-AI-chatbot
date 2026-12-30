import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

export default function GlobalAnalytics({
    range = '30d',
    summary = {},
    channelBreakdown = {},
    planBreakdown = [],
    dailySeries = [],
    recentAlerts = [],
    perTenant = [],
}) {
    const [tenantFilter, setTenantFilter] = useState('');
    const [chartMode, setChartMode] = useState('bars');
    const [hoveredDay, setHoveredDay] = useState(dailySeries[dailySeries.length - 1] || null);

    const kpis = [
        { label: 'Monthly Revenue (MRR)', value: `৳${Number(summary.mrr_bdt || 0).toLocaleString()}`, accent: 'text-emerald-700', bar: 'border-t-4 border-t-emerald-500', bg: 'bg-emerald-50 text-emerald-600' },
        { label: 'Active Tenants', value: `${summary.active_tenants || 0} / ${summary.total_tenants || 0}`, accent: 'text-sky-700', bar: 'border-t-4 border-t-sky-500', bg: 'bg-sky-50 text-sky-600' },
        { label: 'Conversations', value: Number(summary.total_conversations || 0).toLocaleString(), accent: 'text-blue-700', bar: 'border-t-4 border-t-blue-500', bg: 'bg-blue-50 text-blue-600' },
        { label: 'Leads Captured', value: Number(summary.total_leads || 0).toLocaleString(), accent: 'text-indigo-700', bar: 'border-t-4 border-t-indigo-500', bg: 'bg-indigo-50 text-indigo-600' },
        { label: 'Global AI Tokens', value: Number(summary.total_tokens || 0).toLocaleString(), accent: 'text-amber-700', bar: 'border-t-4 border-t-amber-500', bg: 'bg-amber-50 text-amber-600' },
        { label: 'Est. API Cost (USD)', value: `$${Number(summary.total_cost_usd || 0).toFixed(4)}`, accent: 'text-rose-700', bar: 'border-t-4 border-t-rose-500', bg: 'bg-rose-50 text-rose-600' },
    ];

    const totalChannelChats = Math.max(
        1,
        (channelBreakdown.web || 0) + (channelBreakdown.messenger || 0) + (channelBreakdown.instagram || 0) + (channelBreakdown.whatsapp || 0),
    );

    const maxTokensDay = Math.max(1, ...dailySeries.map((d) => Math.max(d.tokens, d.conversations * 100)));
    const filteredTenants = perTenant.filter((t) => !tenantFilter || t.name.toLowerCase().includes(tenantFilter.toLowerCase()));

    const switchRange = (next) => {
        router.get(route('admin.analytics.index'), { range: next }, { preserveState: true, preserveScroll: true });
    };

    return (
        <AppShell title="Super Admin: Global Analytics" subtitle="Platform-wide revenue, daily activity, channel mix, alerts & AI token consumption">
            <Head title="Global Analytics" />

            {/* Range Filter & Export Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex gap-2">
                    {[
                        { id: '7d', label: 'Last 7 Days' },
                        { id: '30d', label: 'Last 30 Days' },
                        { id: 'all', label: 'All Time' },
                    ].map((r) => (
                        <button
                            key={r.id}
                            type="button"
                            onClick={() => switchRange(r.id)}
                            className={`px-3.5 py-2 text-xs ${range === r.id ? 'btn-3d' : 'btn-3d-secondary'}`}
                        >
                            {r.label}
                        </button>
                    ))}
                </div>
                <a href={route('admin.analytics.export')} className="btn-3d-secondary px-4 py-2 text-xs">
                    ↓ Export Global CSV
                </a>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                {kpis.map((k) => (
                    <div key={k.label} className={`card-3d-hover p-5 ${k.bar} flex items-center justify-between gap-3`}>
                        <div>
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">{k.label}</div>
                            <div className={`text-3xl font-black mt-1.5 ${k.accent}`}>{k.value}</div>
                        </div>
                        <div className={`w-11 h-11 rounded-2xl ${k.bg} flex items-center justify-center shadow-inner shrink-0`}>
                            <span className="w-3 h-3 rounded-full bg-current opacity-80" />
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid lg:grid-cols-3 gap-6 mb-6">
                {/* Daily Activity Chart */}
                <div className="lg:col-span-2 card-3d overflow-hidden">
                    <div className="px-6 py-4 bg-gradient-to-r from-sky-600 via-sky-500 to-blue-600 text-white flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-sm font-extrabold">Daily Platform Activity</h2>
                            {hoveredDay && (
                                <p className="text-xs text-sky-100 mt-0.5">
                                    {hoveredDay.label}: <strong className="text-white">{hoveredDay.conversations} chats</strong> •{' '}
                                    <strong className="text-emerald-200">{Number(hoveredDay.tokens).toLocaleString()} tokens</strong>
                                </p>
                            )}
                        </div>
                        <div className="flex items-center gap-1.5 bg-white/15 p-1 rounded-xl">
                            <button
                                type="button"
                                onClick={() => setChartMode('bars')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${chartMode === 'bars' ? 'bg-white text-sky-700 shadow-sm' : 'text-white hover:bg-white/10'}`}
                            >
                                3D Bars
                            </button>
                            <button
                                type="button"
                                onClick={() => setChartMode('area')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${chartMode === 'area' ? 'bg-white text-sky-700 shadow-sm' : 'text-white hover:bg-white/10'}`}
                            >
                                Area Trend
                            </button>
                        </div>
                    </div>
                    <div className="p-6">
                        {chartMode === 'bars' ? (
                            <div className="relative">
                                <div className="absolute inset-0 bottom-6 flex flex-col justify-between pointer-events-none">
                                    {[0, 1, 2, 3].map((row) => (
                                        <div key={row} className="border-b border-dashed border-sky-100 w-full" />
                                    ))}
                                </div>
                                <div className="relative grid gap-2 items-end h-48 pt-3" style={{ gridTemplateColumns: `repeat(${Math.max(1, dailySeries.length)}, minmax(0, 1fr))` }}>
                                    {dailySeries.map((d) => {
                                        const score = Math.max(d.tokens, d.conversations * 100);
                                        const pct = Math.max(8, Math.round((score / maxTokensDay) * 100));
                                        const isSel = hoveredDay?.date === d.date;
                                        return (
                                            <button
                                                key={d.date}
                                                type="button"
                                                onMouseEnter={() => setHoveredDay(d)}
                                                onClick={() => setHoveredDay(d)}
                                                className="flex flex-col items-center gap-1.5 h-full justify-end group"
                                            >
                                                <div
                                                    className={`w-full max-w-[30px] rounded-t-xl transition-all duration-200 ${
                                                        isSel
                                                            ? 'bg-gradient-to-b from-sky-400 to-blue-600 shadow-[0_6px_14px_-2px_rgba(14,165,233,0.6)] scale-105 ring-2 ring-sky-200'
                                                            : 'bg-gradient-to-b from-sky-300 to-sky-500/90 shadow-sm group-hover:from-sky-400 group-hover:to-blue-500'
                                                    }`}
                                                    style={{ height: `${pct}%` }}
                                                />
                                                <span className={`text-[10px] font-bold truncate w-full text-center ${isSel ? 'text-blue-700' : 'text-slate-500'}`}>
                                                    {d.label}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <svg viewBox="0 0 600 180" className="w-full h-44 overflow-visible">
                                    <defs>
                                        <linearGradient id="skyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.45" />
                                            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.02" />
                                        </linearGradient>
                                    </defs>
                                    {[30, 75, 120, 165].map((y) => (
                                        <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="#e0f2fe" strokeDasharray="4 4" />
                                    ))}
                                    {dailySeries.length > 1 && (() => {
                                        const pts = dailySeries.map((d, idx) => {
                                            const x = (idx / (dailySeries.length - 1)) * 580 + 10;
                                            const score = Math.max(d.tokens, d.conversations * 100);
                                            const y = 165 - (score / maxTokensDay) * 140;
                                            return { x, y, d };
                                        });
                                        const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                                        const areaPath = `${linePath} L ${pts[pts.length - 1].x} 165 L ${pts[0].x} 165 Z`;
                                        return (
                                            <>
                                                <path d={areaPath} fill="url(#skyAreaGrad)" />
                                                <path d={linePath} fill="none" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                                                {pts.map(({ x, y, d }) => {
                                                    const isSel = hoveredDay?.date === d.date;
                                                    return (
                                                        <circle
                                                            key={d.date}
                                                            cx={x}
                                                            cy={y}
                                                            r={isSel ? 6 : 4}
                                                            fill={isSel ? '#2563eb' : '#0ea5e9'}
                                                            stroke="#ffffff"
                                                            strokeWidth="2"
                                                            className="cursor-pointer"
                                                            onMouseEnter={() => setHoveredDay(d)}
                                                            onClick={() => setHoveredDay(d)}
                                                        />
                                                    );
                                                })}
                                            </>
                                        );
                                    })()}
                                </svg>
                                <div className="flex justify-between text-[10px] font-bold text-slate-500 px-1">
                                    <span>{dailySeries[0]?.label}</span>
                                    <span>{dailySeries[Math.floor(dailySeries.length / 2)]?.label}</span>
                                    <span>{dailySeries[dailySeries.length - 1]?.label}</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Plan Revenue Breakdown */}
                <div className="card-3d overflow-hidden">
                    <div className="px-5 py-4 bg-gradient-to-r from-sky-50 to-blue-50 border-b border-sky-200/80 flex items-center justify-between">
                        <h2 className="text-sm font-extrabold text-slate-900">Plan Revenue Mix</h2>
                        <Link href={route('admin.plans.index')} className="text-xs font-bold text-sky-700 hover:underline">Manage →</Link>
                    </div>
                    <div className="p-5 space-y-3">
                        {(() => {
                            const maxMrr = Math.max(1, ...planBreakdown.map((x) => Number(x.mrr || 0)));
                            return planBreakdown.map((p) => {
                                const pct = Math.round((Number(p.mrr || 0) / maxMrr) * 100);
                                return (
                                    <div key={p.name} className="p-3 rounded-xl bg-sky-50/50 border border-sky-100 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-xs font-extrabold text-slate-900">{p.name}</div>
                                                <div className="text-[11px] text-slate-500">{p.subscribers} active tenant(s)</div>
                                            </div>
                                            <div className="text-sm font-black text-emerald-700">৳{Number(p.mrr).toLocaleString()}</div>
                                        </div>
                                        <div className="h-2 rounded-full bg-white border border-sky-100 overflow-hidden">
                                            <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-600" style={{ width: `${Math.max(4, pct)}%` }} />
                                        </div>
                                    </div>
                                );
                            });
                        })()}
                    </div>
                </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6 mb-6">
                <div className="card-3d p-6 space-y-3">
                    <h2 className="text-base font-extrabold text-slate-900 mb-2">Platform Omnichannel Breakdown</h2>
                    {[
                        { key: 'web', label: 'Website Widget', color: 'bg-blue-600' },
                        { key: 'messenger', label: 'Facebook Messenger', color: 'bg-indigo-600' },
                        { key: 'instagram', label: 'Instagram DM', color: 'bg-purple-600' },
                        { key: 'whatsapp', label: 'WhatsApp Business', color: 'bg-emerald-600' },
                    ].map((ch) => {
                        const count = channelBreakdown[ch.key] || 0;
                        const pct = Math.round((count / totalChannelChats) * 100);
                        return (
                            <div key={ch.key}>
                                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                                    <span>{ch.label}</span>
                                    <span>{count} chats ({pct}%)</span>
                                </div>
                                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                                    <div className={`h-full ${ch.color}`} style={{ width: `${pct}%` }} />
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="card-3d p-6">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-base font-extrabold text-slate-900">Recent Platform Alerts</h2>
                        <Link href={route('admin.system.index')} className="text-xs font-bold text-indigo-600 hover:underline">System Health →</Link>
                    </div>
                    {recentAlerts.length === 0 ? (
                        <p className="text-sm text-slate-500">No recent alerts across tenants.</p>
                    ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto">
                            {recentAlerts.map((a) => (
                                <div key={a.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                                    <div>
                                        <span className="font-extrabold text-slate-900">{a.business?.name}: </span>
                                        <span className="text-slate-700">{a.title}</span>
                                    </div>
                                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">{a.type}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="card-3d overflow-hidden">
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-extrabold text-slate-900">Per-Tenant Usage Leaderboard</h2>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={tenantFilter}
                            onChange={(e) => setTenantFilter(e.target.value)}
                            placeholder="Filter tenant..."
                            className="input-3d max-w-xs text-xs py-1.5"
                        />
                        <Link href={route('admin.tenants.index')} className="btn-3d-secondary px-3 py-1.5 text-xs">
                            Manage Tenants →
                        </Link>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
                            <tr>
                                <th className="px-5 py-3">Business</th>
                                <th className="px-5 py-3">Plan</th>
                                <th className="px-5 py-3">Conversations</th>
                                <th className="px-5 py-3">Leads</th>
                                <th className="px-5 py-3">Tokens Used</th>
                                <th className="px-5 py-3">Est. Cost</th>
                                <th className="px-5 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredTenants.map((t) => (
                                <tr key={t.id} className="hover:bg-slate-50/70">
                                    <td className="px-5 py-3 font-extrabold text-slate-900">{t.name}</td>
                                    <td className="px-5 py-3">{t.plan_name}</td>
                                    <td className="px-5 py-3">{t.conversations}</td>
                                    <td className="px-5 py-3">{t.leads}</td>
                                    <td className="px-5 py-3 font-bold text-indigo-700">{Number(t.tokens).toLocaleString()}</td>
                                    <td className="px-5 py-3 text-slate-600">${Number(t.cost_usd || 0).toFixed(4)}</td>
                                    <td className="px-5 py-3">
                                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${t.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                            {t.is_active ? 'Active' : 'Suspended'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppShell>
    );
}
