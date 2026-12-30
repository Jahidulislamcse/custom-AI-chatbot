import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

export default function Tenants({ tenants = [], plans = [] }) {
    const { flash } = usePage().props;
    const [showCreate, setShowCreate] = useState(false);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState('');
    const [editPlanId, setEditPlanId] = useState('');
    const [editActive, setEditActive] = useState(true);
    const [editOwnerName, setEditOwnerName] = useState('');
    const [editOwnerEmail, setEditOwnerEmail] = useState('');
    const [editOwnerPassword, setEditOwnerPassword] = useState('');

    const { data, setData, post, processing, reset, errors } = useForm({
        business_name: '',
        owner_name: '',
        owner_email: '',
        password: '',
        plan_id: plans[0]?.id || '',
    });

    const filtered = tenants.filter((t) => {
        const matchSearch = !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.slug.toLowerCase().includes(search.toLowerCase());
        const matchStatus = statusFilter === 'all' || (statusFilter === 'active' ? t.is_active : !t.is_active);
        return matchSearch && matchStatus;
    });

    const createTenant = (e) => {
        e.preventDefault();
        post(route('admin.tenants.store'), {
            onSuccess: () => {
                reset();
                setShowCreate(false);
            },
        });
    };

    const startEdit = (t) => {
        setEditingId(t.id);
        setEditName(t.name);
        setEditPlanId(t.plan_id || '');
        setEditActive(!!t.is_active);
        setEditOwnerName(t.owner_name || '');
        setEditOwnerEmail(t.owner_email || '');
        setEditOwnerPassword('');
    };

    const saveEdit = (e, id) => {
        e.preventDefault();
        router.put(route('admin.tenants.update', id), {
            name: editName,
            plan_id: editPlanId || null,
            is_active: editActive,
            owner_name: editOwnerName || null,
            owner_email: editOwnerEmail || null,
            owner_password: editOwnerPassword || null,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setEditingId(null);
                setEditOwnerPassword('');
            },
        });
    };

    return (
        <AppShell title="Super Admin: Tenant Businesses" subtitle="Search, edit, monitor quotas, enter workspaces & manage SaaS subscriptions">
            <Head title="Tenant Businesses" />

            {flash?.status && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">{flash.status}</div>
            )}

            <div className="card-3d p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search business name or slug..."
                        className="input-3d max-w-xs text-xs py-2"
                    />
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-3d w-auto text-xs py-2">
                        <option value="all">All Status ({tenants.length})</option>
                        <option value="active">Active ({tenants.filter((t) => t.is_active).length})</option>
                        <option value="suspended">Suspended ({tenants.filter((t) => !t.is_active).length})</option>
                    </select>
                </div>
                <button type="button" onClick={() => setShowCreate((v) => !v)} className="btn-3d px-4 py-2 text-xs">
                    {showCreate ? 'Close Form' : '+ Create Tenant Business'}
                </button>
            </div>

            {showCreate && (
                <form onSubmit={createTenant} className="card-3d p-6 mb-6 space-y-4 border-t-4 border-t-indigo-600">
                    <h2 className="text-base font-extrabold text-slate-900">Create New Tenant Business &amp; Owner</h2>
                    <div className="grid sm:grid-cols-2 gap-4">
                        <input type="text" value={data.business_name} onChange={(e) => setData('business_name', e.target.value)} placeholder="Business Name" className="input-3d" required />
                        <input type="text" value={data.owner_name} onChange={(e) => setData('owner_name', e.target.value)} placeholder="Owner Full Name" className="input-3d" required />
                        <input type="email" value={data.owner_email} onChange={(e) => setData('owner_email', e.target.value)} placeholder="Owner Email" className="input-3d" required />
                        <input type="password" value={data.password} onChange={(e) => setData('password', e.target.value)} placeholder="Password (min 6 chars)" className="input-3d" required />
                    </div>
                    <select value={data.plan_id} onChange={(e) => setData('plan_id', e.target.value)} className="input-3d max-w-xs">
                        {plans.map((p) => (
                            <option key={p.id} value={p.id}>{p.name} (৳{p.price_bdt}/mo)</option>
                        ))}
                    </select>
                    {Object.keys(errors).length > 0 && <div className="text-xs font-bold text-rose-600">{Object.values(errors).join(' ')}</div>}
                    <button type="submit" disabled={processing} className="btn-3d px-5 py-2.5 text-sm">
                        {processing ? 'Creating...' : 'Create Business & Owner'}
                    </button>
                </form>
            )}

            <div className="space-y-3">
                {filtered.map((t) => {
                    const pct = t.monthly_limit > 0 ? Math.min(100, Math.round((t.monthly_used / t.monthly_limit) * 100)) : 0;
                    return (
                        <div key={t.id} className="card-3d p-5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2.5">
                                        <h3 className="text-base font-black text-slate-900">{t.name}</h3>
                                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${t.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                            {t.is_active ? 'Active' : 'Suspended'}
                                        </span>
                                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                                            {t.plan_name}
                                        </span>
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">
                                        Slug: <code>{t.slug}</code> • Users: <strong>{t.users_count}</strong> • Chats: <strong>{t.conversations_count}</strong> • Leads: <strong>{t.leads_count}</strong> • KB: <strong>{t.knowledge_sources_count}</strong>
                                    </div>
                                    <div className="mt-2 flex items-center gap-3 max-w-sm">
                                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                                            <div className="h-full bg-indigo-600" style={{ width: `${pct}%` }} />
                                        </div>
                                        <span className="text-[11px] font-bold text-slate-600">
                                            {t.monthly_used}/{t.monthly_limit} msgs ({pct}%)
                                        </span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <button type="button" onClick={() => router.post(route('admin.tenants.enter', t.id))} className="btn-3d px-3.5 py-1.5 text-xs">
                                        Enter Workspace →
                                    </button>
                                    <button type="button" onClick={() => (editingId === t.id ? setEditingId(null) : startEdit(t))} className="btn-3d-secondary px-3 py-1.5 text-xs">
                                        {editingId === t.id ? 'Cancel' : 'Edit'}
                                    </button>
                                    <button type="button" onClick={() => router.post(route('admin.tenants.toggle', t.id))} className="btn-3d-secondary px-3 py-1.5 text-xs">
                                        {t.is_active ? 'Suspend' : 'Activate'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => router.delete(route('admin.tenants.destroy', t.id))}
                                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>

                            {editingId === t.id && (
                                <form onSubmit={(e) => saveEdit(e, t.id)} className="pt-3 border-t border-slate-200 grid sm:grid-cols-3 gap-3 items-end">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Business Name</label>
                                        <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="input-3d text-xs" required />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Subscription Plan</label>
                                        <select value={editPlanId} onChange={(e) => setEditPlanId(e.target.value)} className="input-3d text-xs">
                                            <option value="">No Plan</option>
                                            {plans.map((p) => (
                                                <option key={p.id} value={p.id}>{p.name} (৳{p.price_bdt})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Owner Name</label>
                                        <input type="text" value={editOwnerName} onChange={(e) => setEditOwnerName(e.target.value)} className="input-3d text-xs" />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Owner Email</label>
                                        <input type="email" value={editOwnerEmail} onChange={(e) => setEditOwnerEmail(e.target.value)} className="input-3d text-xs" />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">New Owner Password (optional)</label>
                                        <input type="password" value={editOwnerPassword} onChange={(e) => setEditOwnerPassword(e.target.value)} placeholder="Leave blank to keep" className="input-3d text-xs" />
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                                            <input type="checkbox" checked={editActive} onChange={(e) => setEditActive(e.target.checked)} className="rounded border-slate-300 text-indigo-600" />
                                            Business Active
                                        </label>
                                        <button type="submit" className="btn-3d px-4 py-2 text-xs">
                                            Save Changes
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    );
                })}
            </div>
        </AppShell>
    );
}
