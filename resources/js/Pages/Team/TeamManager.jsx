import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

export default function TeamManager({ members = [], canAddAgent = true }) {
    const { auth } = usePage().props;
    const { data, setData, post, processing, reset, errors } = useForm({
        name: '',
        email: '',
        password: '',
        role: 'agent',
    });

    const addMember = (e) => {
        e.preventDefault();
        post(route('team.store'), {
            onSuccess: () => reset('name', 'email', 'password'),
        });
    };

    return (
        <AppShell title="Team & Support Agents" subtitle="Add support agents, manage roles & preview your workspace as any agent">
            <Head title="Team & Agents" />

            <div className="grid lg:grid-cols-3 gap-6">
                <form onSubmit={addMember} autoComplete="off" className="card-3d p-6 space-y-4 h-fit">
                    <h2 className="text-base font-extrabold text-slate-900">Add Team Member</h2>
                    {!canAddAgent && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                            Agent limit reached for your current SaaS plan. Upgrade to add more.
                        </div>
                    )}
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                        <input type="text" value={data.name} onChange={(e) => setData('name', e.target.value)} className="input-3d" required />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                        <input type="email" value={data.email} onChange={(e) => setData('email', e.target.value)} className="input-3d" required />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                        <input type="password" autoComplete="new-password" value={data.password} onChange={(e) => setData('password', e.target.value)} className="input-3d" required />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Role</label>
                        <select value={data.role} onChange={(e) => setData('role', e.target.value)} className="input-3d">
                            <option value="agent">Support Agent</option>
                            <option value="tenant_admin">Business Admin</option>
                        </select>
                    </div>
                    {Object.keys(errors).length > 0 && <div className="text-xs font-bold text-rose-600">{Object.values(errors).join(' ')}</div>}
                    <button type="submit" disabled={processing || !canAddAgent} className="btn-3d w-full py-2.5 text-sm disabled:opacity-50">
                        {processing ? 'Adding...' : '+ Add Team Member'}
                    </button>
                </form>

                <div className="lg:col-span-2 card-3d overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 font-extrabold text-sm text-slate-900">
                        Workspace Members ({members.length})
                    </div>
                    <div className="divide-y divide-slate-100">
                        {members.map((m) => (
                            <div key={m.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-extrabold text-slate-900">{m.name}</span>
                                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${m.role === 'tenant_admin' ? 'bg-sky-100 text-sky-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                            {m.role.replace('_', ' ')}
                                        </span>
                                    </div>
                                    <div className="text-xs text-slate-500">{m.email}</div>
                                </div>
                                <div className="flex gap-2">
                                    {m.role === 'agent' && (
                                        <button
                                            type="button"
                                            onClick={() => router.post(route('impersonate.start', m.id))}
                                            className="btn-3d-secondary px-3 py-1.5 text-xs text-sky-700"
                                        >
                                            Preview as Agent
                                        </button>
                                    )}
                                    {m.id !== auth?.user?.id && (
                                        <button
                                            type="button"
                                            onClick={() => router.delete(route('team.destroy', m.id))}
                                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200"
                                        >
                                            Remove
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </AppShell>
    );
}
