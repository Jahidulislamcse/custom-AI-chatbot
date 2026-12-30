import { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

const CH_BADGE = {
    messenger: 'bg-blue-100 text-blue-700',
    whatsapp: 'bg-emerald-100 text-emerald-700',
    instagram: 'bg-pink-100 text-pink-700',
    web: 'bg-sky-100 text-sky-700',
};

export default function BrandManager({ brands = [], channels = [], maxBusinesses = 2, canAddBusiness = true }) {
    const { flash } = usePage().props;
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState('');
    const [editDesc, setEditDesc] = useState('');
    const [editChannelIds, setEditChannelIds] = useState([]);

    const { data, setData, post, processing, reset, errors } = useForm({
        name: '',
        description: '',
        channel_ids: [],
    });

    const toggleCreateChannel = (id) => {
        setData(
            'channel_ids',
            data.channel_ids.includes(id) ? data.channel_ids.filter((x) => x !== id) : [...data.channel_ids, id],
        );
    };

    const toggleEditChannel = (id) => {
        setEditChannelIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const createBrand = (e) => {
        e.preventDefault();
        post(route('businesses.store'), {
            onSuccess: () => reset(),
        });
    };

    const startEdit = (b) => {
        setEditingId(b.id);
        setEditName(b.name);
        setEditDesc(b.description || '');
        setEditChannelIds((b.channels || []).map((c) => c.id));
    };

    const saveEdit = (e, id) => {
        e.preventDefault();
        router.put(route('businesses.update', id), {
            name: editName,
            description: editDesc,
            channel_ids: editChannelIds,
        }, {
            preserveScroll: true,
            onSuccess: () => setEditingId(null),
        });
    };

    return (
        <AppShell title="My Businesses" subtitle={`Organize your Facebook Pages, WhatsApp numbers & Instagram accounts into separate businesses (${brands.length} / ${maxBusinesses} used)`}>
            <Head title="My Businesses" />

            {flash?.status && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
                    {flash.status}
                </div>
            )}

            <div className="grid lg:grid-cols-3 gap-6">
                {/* Create Business Card */}
                <form onSubmit={createBrand} className="card-3d p-6 space-y-4 h-fit">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="text-base font-extrabold text-slate-900">Add Business</h2>
                        <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-sky-100 text-sky-800">
                            {brands.length} / {maxBusinesses}
                        </span>
                    </div>

                    {!canAddBusiness && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                            Business limit ({maxBusinesses}) reached for your current SaaS plan. Upgrade to add more.
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Business Name *</label>
                        <input
                            type="text"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="e.g., Amar Bangla Academy"
                            className="input-3d"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Description (Optional)</label>
                        <textarea
                            rows={2}
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="Courses, pricing, and support..."
                            className="input-3d text-xs"
                        />
                    </div>

                    {channels.length > 0 && (
                        <div className="space-y-2">
                            <label className="block text-xs font-bold text-slate-700">Assign Social Channels</label>
                            <div className="flex flex-wrap gap-1.5">
                                {channels.map((c) => {
                                    const active = data.channel_ids.includes(c.id);
                                    return (
                                        <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => toggleCreateChannel(c.id)}
                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                                                active
                                                    ? 'bg-sky-600 text-white border-sky-700'
                                                    : 'bg-white text-slate-700 border-sky-200 hover:border-sky-400'
                                            }`}
                                        >
                                            {active ? '✓ ' : ''}[{c.channel.toUpperCase()}] {c.account_name || c.external_account_id}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {(errors.quota || errors.name) && (
                        <div className="text-xs font-bold text-rose-600">{errors.quota || errors.name}</div>
                    )}

                    <button type="submit" disabled={processing || !canAddBusiness} className="btn-3d w-full py-2.5 text-sm disabled:opacity-50">
                        {processing ? 'Creating...' : '+ Create Business'}
                    </button>
                </form>

                {/* Businesses List */}
                <div className="lg:col-span-2 space-y-4">
                    {brands.length === 0 ? (
                        <div className="card-3d p-8 text-center space-y-2">
                            <div className="text-base font-extrabold text-slate-900">No separate businesses created yet</div>
                            <p className="text-xs text-slate-500">
                                Create up to {maxBusinesses} businesses on your plan, assign Facebook Pages, WhatsApp numbers &amp; Instagram accounts to each, and train Knowledge Base per business.
                            </p>
                        </div>
                    ) : (
                        brands.map((b) => (
                            <div key={b.id} className="card-3d-hover p-5 space-y-3">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-base font-black text-slate-900">{b.name}</h3>
                                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                                                {b.knowledge_sources_count || 0} KB source(s)
                                            </span>
                                        </div>
                                        {b.description && <p className="text-xs text-slate-500 mt-0.5">{b.description}</p>}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <Link
                                            href={route('kb.index', { brand_id: b.id })}
                                            className="btn-3d px-3 py-1.5 text-xs"
                                        >
                                            Train KB →
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={() => (editingId === b.id ? setEditingId(null) : startEdit(b))}
                                            className="btn-3d-secondary px-3 py-1.5 text-xs"
                                        >
                                            {editingId === b.id ? 'Cancel' : 'Edit'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => router.delete(route('businesses.destroy', b.id))}
                                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2 pt-1">
                                    {(b.channels || []).length === 0 ? (
                                        <span className="text-xs text-slate-400">No channels assigned yet — click Edit or assign in Channels &amp; Widget.</span>
                                    ) : (
                                        b.channels.map((c) => (
                                            <span key={c.id} className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${CH_BADGE[c.channel] || 'bg-slate-100 text-slate-700'}`}>
                                                {c.channel.toUpperCase()}: {c.account_name || c.external_account_id}
                                            </span>
                                        ))
                                    )}
                                </div>

                                {editingId === b.id && (
                                    <form onSubmit={(e) => saveEdit(e, b.id)} className="pt-3 border-t border-sky-100 space-y-3">
                                        <div className="grid sm:grid-cols-2 gap-3">
                                            <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="input-3d text-xs" required />
                                            <input type="text" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} placeholder="Description" className="input-3d text-xs" />
                                        </div>
                                        {channels.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5">
                                                {channels.map((c) => {
                                                    const active = editChannelIds.includes(c.id);
                                                    return (
                                                        <button
                                                            key={c.id}
                                                            type="button"
                                                            onClick={() => toggleEditChannel(c.id)}
                                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                                                                active
                                                                    ? 'bg-sky-600 text-white border-sky-700'
                                                                    : 'bg-white text-slate-700 border-sky-200'
                                                            }`}
                                                        >
                                                            {active ? '✓ ' : ''}[{c.channel.toUpperCase()}] {c.account_name || c.external_account_id}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                        <button type="submit" className="btn-3d px-4 py-1.5 text-xs">
                                            Save Business
                                        </button>
                                    </form>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </AppShell>
    );
}
