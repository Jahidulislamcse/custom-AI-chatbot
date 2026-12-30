import { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

const THEME_SWATCHES = [
    '#10b981', '#0d9488', '#0ea5e9', '#3b82f6', '#6366f1',
    '#ec4899', '#ef4444', '#f97316', '#d97706', '#334155',
];

const TAB_ICONS = {
    profile: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
    security: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
    business: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
    branding: 'M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01',
    payment: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
};

function TabIcon({ id }) {
    return (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d={TAB_ICONS[id]} />
        </svg>
    );
}

export default function Edit({ mustVerifyEmail, status, businessProfile = null }) {
    const { auth, quota } = usePage().props;
    const user = auth?.user;
    const canManageBusiness = Boolean(businessProfile) && ['tenant_admin', 'super_admin'].includes(user?.role);

    const [tab, setTab] = useState('profile');

    const bizForm = useForm({
        name: businessProfile?.name || '',
        widget_title: businessProfile?.widget_title || '',
        widget_color: businessProfile?.widget_color || '#0ea5e9',
        bot_avatar_file: null,
    });

    const completedFields = [
        Boolean(user?.name),
        Boolean(user?.email),
        Boolean(user?.avatar_path),
        Boolean(businessProfile?.name),
        Boolean(businessProfile?.bot_avatar_path),
    ].filter(Boolean).length;
    const completionPct = Math.round((completedFields / 5) * 100);

    const saveBusiness = (e) => {
        e.preventDefault();
        bizForm.post(route('profile.business'), { forceFormData: true, preserveScroll: true });
    };

    const youTabs = [
        { id: 'profile', label: 'Profile' },
        { id: 'security', label: 'Security' },
    ];

    const businessTabs = canManageBusiness
        ? [
              { id: 'business', label: 'Business' },
              { id: 'branding', label: 'Branding' },
              { id: 'payment', label: 'Payment Info' },
          ]
        : [];

    return (
        <AppShell title="Profile" subtitle="Manage your account, security, business identity, branding & plan">
            <Head title="Profile" />

            <div className="max-w-6xl space-y-6">
                {/* Top Profile Summary Card */}
                <div className="card-3d p-5 sm:p-6 bg-gradient-to-r from-emerald-50/60 via-white to-sky-50/60 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                        {user?.avatar_path ? (
                            <img src={user.avatar_path} alt={user.name} className="w-14 h-14 rounded-full object-cover border-2 border-emerald-300 shadow-sm shrink-0" />
                        ) : (
                            <div className="w-14 h-14 rounded-full bg-indigo-100 border-2 border-indigo-200 text-indigo-700 flex items-center justify-center text-lg font-black shrink-0">
                                {(user?.name || 'U').slice(0, 2).toUpperCase()}
                            </div>
                        )}
                        <div className="min-w-0">
                            <div className="text-lg font-black text-slate-900 truncate">{user?.name}</div>
                            <div className="text-xs text-slate-500 truncate">{user?.email}</div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                    {user?.role?.replace('_', ' ')}
                                </span>
                                {businessProfile?.name && (
                                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                        {businessProfile.name}
                                    </span>
                                )}
                                {businessProfile?.plan_name && (
                                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                                        {businessProfile.plan_name}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full border-4 border-emerald-500/80 flex items-center justify-center text-xs font-black text-slate-800 bg-white">
                            {completionPct}%
                        </div>
                        <div className="text-xs">
                            <div className="font-extrabold text-slate-800">Profile complete</div>
                            <div className="text-slate-500">{5 - completedFields} fields left</div>
                        </div>
                    </div>
                </div>

                {/* Tabbed Content Layout */}
                <div className="grid lg:grid-cols-12 gap-6 items-start">
                    {/* Left Sub-Nav */}
                    <div className="lg:col-span-3 card-3d p-3 space-y-4">
                        <div>
                            <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">You</div>
                            <div className="space-y-1">
                                {youTabs.map((t) => (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => setTab(t.id)}
                                        className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${
                                            tab === t.id ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        <TabIcon id={t.id} />
                                        <span>{t.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {businessTabs.length > 0 && (
                            <div>
                                <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Business</div>
                                <div className="space-y-1">
                                    {businessTabs.map((t) => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => setTab(t.id)}
                                            className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${
                                                tab === t.id ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'text-slate-700 hover:bg-slate-50'
                                            }`}
                                        >
                                            <TabIcon id={t.id} />
                                            <span>{t.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Content Panel */}
                    <div className="lg:col-span-9 card-3d p-6">
                        {tab === 'profile' && (
                            <UpdateProfileInformationForm
                                mustVerifyEmail={mustVerifyEmail}
                                status={status}
                                className="max-w-2xl"
                            />
                        )}

                        {tab === 'security' && (
                            <UpdatePasswordForm className="max-w-xl" />
                        )}

                        {tab === 'business' && canManageBusiness && (
                            <form onSubmit={saveBusiness} className="space-y-4 max-w-2xl">
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900">Business Information</h3>
                                    <p className="text-xs text-slate-500">Your company&apos;s identity across your workspace and chat widget.</p>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">Company Name</label>
                                        <input
                                            type="text"
                                            value={bizForm.data.name}
                                            onChange={(e) => bizForm.setData('name', e.target.value)}
                                            className="input-3d"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">Widget Display Title</label>
                                        <input
                                            type="text"
                                            value={bizForm.data.widget_title}
                                            onChange={(e) => bizForm.setData('widget_title', e.target.value)}
                                            className="input-3d"
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button type="submit" disabled={bizForm.processing} className="btn-3d px-5 py-2 text-xs">
                                        {bizForm.processing ? 'Saving...' : 'Save Business Info'}
                                    </button>
                                    {bizForm.recentlySuccessful && <span className="text-xs font-bold text-emerald-700">✓ Saved</span>}
                                </div>
                            </form>
                        )}

                        {tab === 'branding' && canManageBusiness && (
                            <form onSubmit={saveBusiness} className="space-y-5 max-w-2xl">
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900">Branding</h3>
                                    <p className="text-xs text-slate-500">Your company logo and theme color across your chat widget and workspace.</p>
                                </div>

                                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
                                    <div className="text-xs font-extrabold text-slate-800">Company Logo</div>
                                    <div className="flex flex-wrap items-center gap-4">
                                        {businessProfile?.bot_avatar_path ? (
                                            <img src={businessProfile.bot_avatar_path} alt="Company Logo" className="w-16 h-16 rounded-xl object-cover border border-slate-300 bg-white" />
                                        ) : (
                                            <div className="w-16 h-16 rounded-xl border border-dashed border-slate-300 bg-white flex items-center justify-center text-[11px] font-bold text-slate-400">
                                                No logo
                                            </div>
                                        )}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => bizForm.setData('bot_avatar_file', e.target.files[0])}
                                            className="text-xs text-slate-600"
                                        />
                                    </div>
                                </div>

                                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
                                    <div className="text-xs font-extrabold text-slate-800">Theme Color</div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {THEME_SWATCHES.map((hex) => (
                                            <button
                                                key={hex}
                                                type="button"
                                                onClick={() => bizForm.setData('widget_color', hex)}
                                                className={`w-8 h-8 rounded-lg border-2 transition ${
                                                    bizForm.data.widget_color.toLowerCase() === hex ? 'border-slate-900 scale-110' : 'border-white'
                                                }`}
                                                style={{ backgroundColor: hex }}
                                                aria-label={`Select color ${hex}`}
                                            />
                                        ))}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3 pt-1">
                                        <input
                                            type="text"
                                            value={bizForm.data.widget_color}
                                            onChange={(e) => bizForm.setData('widget_color', e.target.value)}
                                            className="input-3d w-32 text-xs font-mono"
                                        />
                                        <span className="px-3 py-1.5 rounded-lg text-xs font-bold text-white" style={{ backgroundColor: bizForm.data.widget_color }}>
                                            Button
                                        </span>
                                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-white border" style={{ color: bizForm.data.widget_color, borderColor: bizForm.data.widget_color }}>
                                            Badge
                                        </span>
                                        <span className="text-xs font-bold underline" style={{ color: bizForm.data.widget_color }}>
                                            Link
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <button type="submit" disabled={bizForm.processing} className="btn-3d px-5 py-2 text-xs">
                                        {bizForm.processing ? 'Saving...' : 'Save Branding'}
                                    </button>
                                    {bizForm.recentlySuccessful && <span className="text-xs font-bold text-emerald-700">✓ Saved</span>}
                                </div>
                            </form>
                        )}

                        {tab === 'payment' && canManageBusiness && (
                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900">Payment Information</h3>
                                    <p className="text-xs text-slate-500">Your active SaaS plan, renewal date, and monthly message quota.</p>
                                </div>
                                <div className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 flex flex-wrap items-center justify-between gap-4">
                                    <div>
                                        <div className="text-[10px] font-extrabold uppercase text-slate-500">Current Plan</div>
                                        <div className="text-xl font-black text-slate-900">{businessProfile?.plan_name}</div>
                                        {quota && (
                                            <div className="text-xs text-slate-600 mt-1">
                                                Usage: {quota.used} / {quota.limit} messages ({quota.pct}%)
                                            </div>
                                        )}
                                    </div>
                                    {businessProfile?.ends_at && (
                                        <div>
                                            <div className="text-[10px] font-extrabold uppercase text-slate-500">Valid Until</div>
                                            <div className="text-sm font-extrabold text-slate-900">{businessProfile.ends_at}</div>
                                        </div>
                                    )}
                                    <Link href={route('billing.index')} className="btn-3d px-4 py-2 text-xs">
                                        Change Plan
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppShell>
    );
}
