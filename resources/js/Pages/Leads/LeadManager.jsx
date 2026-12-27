import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

export default function LeadManager({ leads = [] }) {
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const filtered = leads.filter((l) => {
        const q = search.toLowerCase();
        const matchesSearch =
            (l.name || '').toLowerCase().includes(q) ||
            (l.phone || '').toLowerCase().includes(q) ||
            (l.email || '').toLowerCase().includes(q) ||
            (l.inquiry || '').toLowerCase().includes(q);
        const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    return (
        <AppShell title="Lead CRM" subtitle="Automatically captured Name, Phone, Email & Inquiry records across all channels">
            <Head title="Lead CRM" />

            <div className="flex flex-wrap gap-3 justify-between items-center mb-6">
                <div className="flex flex-wrap gap-2 items-center">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name, phone, email, inquiry..."
                        className="input-3d w-64"
                    />
                    {['all', 'new', 'contacted', 'qualified', 'closed'].map((st) => (
                        <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`px-3 py-2 text-xs uppercase ${statusFilter === st ? 'btn-3d' : 'btn-3d-secondary'}`}
                        >
                            {st}
                        </button>
                    ))}
                </div>
                <a href={route('leads.export')} className="btn-3d px-4 py-2 text-xs">
                    ↓ Export CSV
                </a>
            </div>

            <div className="card-3d overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-100 border-b border-slate-200 text-xs uppercase font-extrabold text-slate-600">
                            <tr>
                                <th className="px-4 py-3">Lead</th>
                                <th className="px-4 py-3">Contact</th>
                                <th className="px-4 py-3">Inquiry</th>
                                <th className="px-4 py-3">Channel</th>
                                <th className="px-4 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                                        No leads captured yet.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((l) => (
                                    <tr key={l.id} className="hover:bg-sky-50/40">
                                        <td className="px-4 py-3 font-extrabold text-slate-900">{l.name || 'Unnamed'}</td>
                                        <td className="px-4 py-3 text-xs text-slate-700">
                                            <div>{l.phone || '—'}</div>
                                            <div className="text-slate-500">{l.email || '—'}</div>
                                        </td>
                                        <td className="px-4 py-3 text-slate-700 max-w-xs">{l.inquiry || '—'}</td>
                                        <td className="px-4 py-3">
                                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-indigo-100 text-indigo-700">
                                                {l.channel}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <select
                                                value={l.status}
                                                onChange={(e) => router.post(route('leads.status', l.id), { status: e.target.value })}
                                                className="rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 px-2.5 py-1.5"
                                            >
                                                <option value="new">New</option>
                                                <option value="contacted">Contacted</option>
                                                <option value="qualified">Qualified</option>
                                                <option value="closed">Closed</option>
                                            </select>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppShell>
    );
}
