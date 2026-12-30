import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

export default function Plans({ plans = [] }) {
    const { flash } = usePage().props;
    const [editingId, setEditingId] = useState(null);

    const { data, setData, post, processing, reset } = useForm({
        name: '',
        description: '',
        price_bdt: 1500,
        monthly_message_limit: 1000,
        max_kb_sources: 5,
        max_agents: 2,
        max_businesses: 2,
        features_text: 'Website Chat Widget\nFacebook Messenger & IG\n24/7 AI Auto-Replies',
        is_popular: false,
    });

    const editForm = useForm({
        name: '',
        description: '',
        price_bdt: 0,
        monthly_message_limit: 1000,
        max_kb_sources: 5,
        max_agents: 2,
        max_businesses: 2,
        features_text: '',
        is_popular: false,
        is_active: true,
    });

    const createPlan = (e) => {
        e.preventDefault();
        post(route('admin.plans.store'), {
            data: {
                ...data,
                features: data.features_text.split('\n').map((f) => f.trim()).filter(Boolean),
            },
            onSuccess: () => reset(),
        });
    };

    const startEdit = (p) => {
        setEditingId(p.id);
        editForm.setData({
            name: p.name,
            description: p.description || '',
            price_bdt: p.price_bdt,
            monthly_message_limit: p.monthly_message_limit,
            max_kb_sources: p.max_kb_sources,
            max_agents: p.max_agents,
            max_businesses: p.max_businesses || 2,
            features_text: (p.features_json || []).join('\n'),
            is_popular: !!p.is_popular,
            is_active: !!p.is_active,
        });
    };

    const saveEdit = (e, id) => {
        e.preventDefault();
        router.put(route('admin.plans.update', id), {
            ...editForm.data,
            features: editForm.data.features_text.split('\n').map((f) => f.trim()).filter(Boolean),
        }, {
            preserveScroll: true,
            onSuccess: () => setEditingId(null),
        });
    };

    return (
        <AppShell title="Super Admin: SaaS Plans" subtitle="Create, customize & price subscription tiers with feature lists & quota limits">
            <Head title="SaaS Plans" />

            {flash?.status && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">{flash.status}</div>
            )}
            {flash?.error && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">{flash.error}</div>
            )}

            <div className="grid lg:grid-cols-3 gap-6">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        router.post(route('admin.plans.store'), {
                            ...data,
                            features: data.features_text.split('\n').map((f) => f.trim()).filter(Boolean),
                        }, { onSuccess: () => reset() });
                    }}
                    className="card-3d p-6 space-y-4 h-fit border-t-4 border-t-indigo-600"
                >
                    <h2 className="text-base font-extrabold text-slate-900">+ Create New SaaS Plan</h2>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Plan Name</label>
                        <input type="text" value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder="e.g., Enterprise" className="input-3d" required />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Short Description</label>
                        <input type="text" value={data.description} onChange={(e) => setData('description', e.target.value)} placeholder="Best for growing teams" className="input-3d" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Price (BDT/mo)</label>
                            <input type="number" value={data.price_bdt} onChange={(e) => setData('price_bdt', Number(e.target.value))} className="input-3d" required />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Msg Limit / mo</label>
                            <input type="number" value={data.monthly_message_limit} onChange={(e) => setData('monthly_message_limit', Number(e.target.value))} className="input-3d" required />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Max KB Sources</label>
                            <input type="number" value={data.max_kb_sources} onChange={(e) => setData('max_kb_sources', Number(e.target.value))} className="input-3d" required />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Max Agents</label>
                            <input type="number" value={data.max_agents} onChange={(e) => setData('max_agents', Number(e.target.value))} className="input-3d" required />
                        </div>
                        <div className="col-span-2">
                            <label className="block text-xs font-bold text-slate-700 mb-1">Max Businesses (My Businesses Limit)</label>
                            <input type="number" min="1" value={data.max_businesses} onChange={(e) => setData('max_businesses', Number(e.target.value))} className="input-3d" required />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Feature Highlights (one per line)</label>
                        <textarea rows={3} value={data.features_text} onChange={(e) => setData('features_text', e.target.value)} className="input-3d text-xs" />
                    </div>
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                        <input type="checkbox" checked={data.is_popular} onChange={(e) => setData('is_popular', e.target.checked)} className="rounded border-slate-300 text-indigo-600" />
                        Highlight as "Most Popular"
                    </label>
                    <button type="submit" disabled={processing} className="btn-3d w-full py-2.5 text-sm">
                        Create Plan
                    </button>
                </form>

                <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4 h-fit">
                    {plans.map((p) => (
                        <div key={p.id} className={`card-3d p-5 flex flex-col justify-between ${p.is_popular ? 'border-indigo-500 ring-2 ring-indigo-500/15' : ''}`}>
                            {editingId === p.id ? (
                                <form onSubmit={(e) => saveEdit(e, p.id)} className="space-y-3">
                                    <input type="text" value={editForm.data.name} onChange={(e) => editForm.setData('name', e.target.value)} className="input-3d text-sm font-bold" required />
                                    <input type="text" value={editForm.data.description} onChange={(e) => editForm.setData('description', e.target.value)} placeholder="Description" className="input-3d text-xs" />
                                    <div className="grid grid-cols-2 gap-2">
                                        <input type="number" value={editForm.data.price_bdt} onChange={(e) => editForm.setData('price_bdt', Number(e.target.value))} className="input-3d text-xs" placeholder="BDT" />
                                        <input type="number" value={editForm.data.monthly_message_limit} onChange={(e) => editForm.setData('monthly_message_limit', Number(e.target.value))} className="input-3d text-xs" placeholder="Msgs" />
                                        <input type="number" value={editForm.data.max_kb_sources} onChange={(e) => editForm.setData('max_kb_sources', Number(e.target.value))} className="input-3d text-xs" placeholder="KB" />
                                        <input type="number" value={editForm.data.max_agents} onChange={(e) => editForm.setData('max_agents', Number(e.target.value))} className="input-3d text-xs" placeholder="Agents" />
                                        <input type="number" min="1" value={editForm.data.max_businesses} onChange={(e) => editForm.setData('max_businesses', Number(e.target.value))} className="input-3d text-xs col-span-2" placeholder="Max Businesses" />
                                    </div>
                                    <textarea rows={3} value={editForm.data.features_text} onChange={(e) => editForm.setData('features_text', e.target.value)} placeholder="One feature per line" className="input-3d text-xs" />
                                    <div className="flex flex-wrap gap-4">
                                        <label className="flex items-center gap-1.5 text-xs font-bold">
                                            <input type="checkbox" checked={editForm.data.is_active} onChange={(e) => editForm.setData('is_active', e.target.checked)} />
                                            Active
                                        </label>
                                        <label className="flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                                            <input type="checkbox" checked={editForm.data.is_popular} onChange={(e) => editForm.setData('is_popular', e.target.checked)} />
                                            Popular
                                        </label>
                                    </div>
                                    <div className="flex gap-2">
                                        <button type="submit" className="btn-3d px-3 py-1.5 text-xs">Save</button>
                                        <button type="button" onClick={() => setEditingId(null)} className="btn-3d-secondary px-3 py-1.5 text-xs">Cancel</button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-lg font-black text-slate-900">{p.name}</h3>
                                                {p.is_popular && <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-indigo-600 text-white">Popular</span>}
                                            </div>
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${p.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                                                {p.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </div>
                                        {p.description && <p className="text-xs text-slate-500 mt-1">{p.description}</p>}
                                        <div className="text-2xl font-black text-indigo-700 mt-2">
                                            ৳{Number(p.price_bdt).toLocaleString()} <span className="text-xs font-semibold text-slate-500">/mo</span>
                                        </div>
                                        <ul className="mt-3 space-y-1 text-xs text-slate-700">
                                            <li>• <strong>{Number(p.monthly_message_limit).toLocaleString()}</strong> monthly AI replies</li>
                                            <li>• <strong>{p.max_kb_sources}</strong> Knowledge Base sources</li>
                                            <li>• <strong>{p.max_agents}</strong> Human Support Agents</li>
                                            <li>• <strong>{p.max_businesses || 2}</strong> Businesses (Sub-Brands)</li>
                                            {(p.features_json || []).map((f, i) => (
                                                <li key={i} className="text-emerald-700 font-semibold">✓ {f}</li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-slate-500">{p.subscriptions_count} active tenant(s)</span>
                                        <div className="flex gap-2">
                                            <button type="button" onClick={() => startEdit(p)} className="btn-3d-secondary px-3 py-1 text-xs">
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => router.delete(route('admin.plans.destroy', p.id))}
                                                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </AppShell>
    );
}
