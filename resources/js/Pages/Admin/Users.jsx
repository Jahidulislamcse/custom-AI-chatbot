import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';
import ImagePreviewInput from '@/Components/ImagePreviewInput';

export default function Users({ users = [], businesses = [] }) {
    const { auth, flash } = usePage().props;
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [showCreate, setShowCreate] = useState(false);
    const [editingUser, setEditingUser] = useState(null);

    const createForm = useForm({
        name: '',
        email: '',
        password: '',
        role: 'agent',
        business_id: businesses[0]?.id || '',
        is_active: true,
        avatar_url: '',
        avatar_file: null,
    });

    const editForm = useForm({
        name: '',
        email: '',
        role: 'agent',
        business_id: '',
        is_active: true,
        password: '',
        avatar_url: '',
        avatar_file: null,
    });

    const filtered = users.filter((u) => {
        const matchSearch = !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
        const matchRole = roleFilter === 'all' || u.role === roleFilter;
        const matchStatus = statusFilter === 'all' || (statusFilter === 'active' ? u.is_active : !u.is_active);
        return matchSearch && matchRole && matchStatus;
    });

    const submitCreate = (e) => {
        e.preventDefault();
        createForm.post(route('admin.users.store'), {
            forceFormData: true,
            onSuccess: () => {
                createForm.reset();
                setShowCreate(false);
            },
        });
    };

    const startEdit = (u) => {
        setEditingUser(u);
        editForm.setData({
            name: u.name,
            email: u.email,
            role: u.role,
            business_id: u.business_id || '',
            is_active: !!u.is_active,
            password: '',
            avatar_url: u.avatar_path || '',
            avatar_file: null,
        });
    };

    const submitEdit = (e) => {
        e.preventDefault();
        if (!editingUser) return;
        editForm.transform((d) => ({ ...d, _method: 'put' }));
        editForm.post(route('admin.users.update', editingUser.id), {
            forceFormData: true,
            onSuccess: () => setEditingUser(null),
        });
    };

    return (
        <AppShell title="Super Admin: Global Users" subtitle="Create, edit, activate/deactivate accounts & manage user avatars across all tenants">
            <Head title="Global Users" />

            {flash?.status && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">{flash.status}</div>
            )}
            {flash?.error && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">{flash.error}</div>
            )}

            <div className="card-3d p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name or email..."
                        className="input-3d max-w-xs text-xs py-2"
                    />
                    <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input-3d w-auto text-xs py-2">
                        <option value="all">All Roles</option>
                        <option value="super_admin">Super Admin</option>
                        <option value="tenant_admin">Tenant Admin</option>
                        <option value="agent">Agent</option>
                    </select>
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-3d w-auto text-xs py-2">
                        <option value="all">All Status</option>
                        <option value="active">Active Only</option>
                        <option value="inactive">Inactive Only</option>
                    </select>
                </div>
                <button type="button" onClick={() => setShowCreate((v) => !v)} className="btn-3d px-4 py-2 text-xs">
                    {showCreate ? 'Close Form' : '+ Add New User'}
                </button>
            </div>

            {showCreate && (
                <form onSubmit={submitCreate} className="card-3d p-6 mb-6 space-y-4 border-t-4 border-t-indigo-600">
                    <h2 className="text-base font-extrabold text-slate-900">Create Platform / Tenant User</h2>
                    <div className="grid sm:grid-cols-3 gap-4">
                        <input type="text" value={createForm.data.name} onChange={(e) => createForm.setData('name', e.target.value)} placeholder="Full Name" className="input-3d" required />
                        <input type="email" value={createForm.data.email} onChange={(e) => createForm.setData('email', e.target.value)} placeholder="Email Address" className="input-3d" required />
                        <input type="password" value={createForm.data.password} onChange={(e) => createForm.setData('password', e.target.value)} placeholder="Password (min 6 chars)" className="input-3d" required />
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                        <select value={createForm.data.role} onChange={(e) => createForm.setData('role', e.target.value)} className="input-3d">
                            <option value="agent">Agent</option>
                            <option value="tenant_admin">Tenant Admin</option>
                            <option value="super_admin">Super Admin</option>
                        </select>
                        <select
                            value={createForm.data.business_id}
                            onChange={(e) => createForm.setData('business_id', e.target.value)}
                            disabled={createForm.data.role === 'super_admin'}
                            className="input-3d"
                        >
                            <option value="">Platform (No Tenant)</option>
                            {businesses.map((b) => (
                                <option key={b.id} value={b.id}>{b.name}</option>
                            ))}
                        </select>
                        <ImagePreviewInput
                            file={createForm.data.avatar_file}
                            onChange={(f) => createForm.setData('avatar_file', f)}
                            rounded="rounded-full"
                            sizeClass="w-10 h-10"
                            alt="New User Avatar"
                            placeholder="Avatar"
                        />
                    </div>
                    <button type="submit" disabled={createForm.processing} className="btn-3d px-5 py-2.5 text-xs">
                        {createForm.processing ? 'Creating...' : 'Create User'}
                    </button>
                </form>
            )}

            {editingUser && (
                <form onSubmit={submitEdit} className="card-3d p-6 mb-6 space-y-4 border-t-4 border-t-amber-500">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-extrabold text-slate-900">Edit User: {editingUser.name}</h2>
                        <button type="button" onClick={() => setEditingUser(null)} className="text-xs font-bold text-slate-500 hover:text-slate-800">Cancel</button>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                            <input type="text" value={editForm.data.name} onChange={(e) => editForm.setData('name', e.target.value)} className="input-3d" required />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                            <input type="email" value={editForm.data.email} onChange={(e) => editForm.setData('email', e.target.value)} className="input-3d" required />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">New Password (optional)</label>
                            <input type="password" value={editForm.data.password} onChange={(e) => editForm.setData('password', e.target.value)} placeholder="Leave blank to keep" className="input-3d" />
                        </div>
                    </div>
                    <div className="grid sm:grid-cols-4 gap-4 items-end">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Role</label>
                            <select value={editForm.data.role} onChange={(e) => editForm.setData('role', e.target.value)} className="input-3d">
                                <option value="agent">Agent</option>
                                <option value="tenant_admin">Tenant Admin</option>
                                <option value="super_admin">Super Admin</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Tenant Business</label>
                            <select value={editForm.data.business_id} onChange={(e) => editForm.setData('business_id', e.target.value)} disabled={editForm.data.role === 'super_admin'} className="input-3d">
                                <option value="">Platform</option>
                                {businesses.map((b) => (
                                    <option key={b.id} value={b.id}>{b.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Upload Avatar / Logo</label>
                            <ImagePreviewInput
                                file={editForm.data.avatar_file}
                                currentUrl={editingUser.avatar_path || ''}
                                onChange={(f) => editForm.setData('avatar_file', f)}
                                rounded="rounded-full"
                                sizeClass="w-10 h-10"
                                alt={editingUser.name}
                                placeholder={editingUser.name?.charAt(0)?.toUpperCase() || 'U'}
                            />
                        </div>
                        <label className="flex items-center gap-2 text-sm font-bold text-slate-700 pb-2">
                            <input type="checkbox" checked={editForm.data.is_active} onChange={(e) => editForm.setData('is_active', e.target.checked)} className="rounded border-slate-300 text-indigo-600" />
                            Account Active
                        </label>
                    </div>
                    <button type="submit" disabled={editForm.processing} className="btn-3d px-5 py-2.5 text-xs">
                        {editForm.processing ? 'Saving...' : 'Save User Changes'}
                    </button>
                </form>
            )}

            <div className="card-3d overflow-hidden">
                <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                    <h2 className="text-sm font-extrabold uppercase tracking-wider">Platform &amp; Tenant Users ({filtered.length})</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
                            <tr>
                                <th className="px-5 py-3">User</th>
                                <th className="px-5 py-3">Role</th>
                                <th className="px-5 py-3">Tenant</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3">Joined</th>
                                <th className="px-5 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filtered.map((u) => {
                                const initials = u.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
                                return (
                                    <tr key={u.id} className="hover:bg-slate-50/70">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-3">
                                                {u.avatar_path ? (
                                                    <img src={u.avatar_path} alt={u.name} className="w-9 h-9 rounded-full object-cover border border-slate-300" />
                                                ) : (
                                                    <div className="w-9 h-9 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs font-extrabold">{initials}</div>
                                                )}
                                                <div>
                                                    <div className="font-extrabold text-slate-900">{u.name}</div>
                                                    <div className="text-xs text-slate-500">{u.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                                                u.role === 'super_admin'
                                                    ? 'bg-indigo-100 text-indigo-700'
                                                    : u.role === 'tenant_admin'
                                                    ? 'bg-sky-100 text-sky-700'
                                                    : 'bg-slate-100 text-slate-700'
                                            }`}>
                                                {u.role.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 font-semibold text-slate-700">{u.business_name}</td>
                                        <td className="px-5 py-3.5">
                                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                                {u.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-slate-500">{u.created_at}</td>
                                        <td className="px-5 py-3.5 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button type="button" onClick={() => startEdit(u)} className="btn-3d-secondary px-2.5 py-1 text-xs">
                                                    Edit
                                                </button>
                                                {u.id !== auth?.user?.id && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => router.post(route('admin.users.toggle', u.id))}
                                                            className="btn-3d-secondary px-2.5 py-1 text-xs"
                                                        >
                                                            {u.is_active ? 'Deactivate' : 'Activate'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => router.delete(route('admin.users.destroy', u.id))}
                                                            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200"
                                                        >
                                                            Delete
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppShell>
    );
}
