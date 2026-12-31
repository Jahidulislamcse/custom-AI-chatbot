import { useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import NotificationBell from '@/Components/NotificationBell';

const ICONS = {
    overview: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    inbox: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z',
    leads: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
    kb: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
    channels: 'M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1',
    analytics: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
    team: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
    settings: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z',
    billing: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
    tenants: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
    plans: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    health: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
};

function NavIcon({ path }) {
    return (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d={path} />
        </svg>
    );
}

export default function AppShell({ title, subtitle, fullWidth = false, children }) {
    const { auth, quota, platform_brand } = usePage().props;
    const user = auth?.user;
    const [mobileOpen, setMobileOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);

    const isSuperAdmin = user?.role === 'super_admin';
    const isAdmin = user?.role === 'tenant_admin' || isSuperAdmin;
    const onAdminRoute = route().current('admin.*');
    const inTenantWorkspace = Boolean(user?.business_id) && (!isSuperAdmin || !onAdminRoute);

    const workspaceNav = [
        { name: 'Overview', routeName: 'dashboard', icon: ICONS.overview, active: route().current('dashboard') },
        { name: 'Live Inbox', routeName: 'inbox.index', icon: ICONS.inbox, active: route().current('inbox.*') },
        { name: 'Lead CRM', routeName: 'leads.index', icon: ICONS.leads, active: route().current('leads.*') },
        { name: 'Training Center', routeName: 'kb.index', icon: ICONS.kb, active: route().current('kb.*') },
        { name: 'Channels & Widget', routeName: 'channels.index', icon: ICONS.channels, active: route().current('channels.*') },
        { name: 'Analytics & Logs', routeName: 'analytics.index', icon: ICONS.analytics, active: route().current('analytics.*') },
    ];

    const adminNav = [
        { name: 'My Businesses', routeName: 'businesses.index', icon: ICONS.tenants, active: route().current('businesses.*') },
        { name: 'Team & Agents', routeName: 'team.index', icon: ICONS.team, active: route().current('team.*') },
        { name: 'Settings', routeName: 'settings.index', icon: ICONS.settings, active: route().current('settings.*') },
        { name: 'Billing & Plan', routeName: 'billing.index', icon: ICONS.billing, active: route().current('billing.*') },
    ];

    const superAdminNav = [
        { name: 'Global Analytics', routeName: 'admin.analytics.index', icon: ICONS.analytics, active: route().current('admin.analytics.*') },
        { name: 'Tenant Businesses', routeName: 'admin.tenants.index', icon: ICONS.tenants, active: route().current('admin.tenants.*') },
        { name: 'SaaS Plans', routeName: 'admin.plans.index', icon: ICONS.plans, active: route().current('admin.plans.*') },
        { name: 'Global Users', routeName: 'admin.users.index', icon: ICONS.team, active: route().current('admin.users.*') },
        { name: 'System & Queue Health', routeName: 'admin.system.index', icon: ICONS.health, active: route().current('admin.system.*') },
        { name: 'Platform Settings', routeName: 'admin.settings.index', icon: ICONS.settings, active: route().current('admin.settings.*') },
    ];

    const initials = (user?.name || 'U')
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    const renderGroup = (label, items) => (
        <div className="mb-6">
            <div className="px-3 mb-2 text-[11px] font-extrabold uppercase tracking-widest text-sky-700/80">{label}</div>
            <div className="space-y-1.5">
                {items.map((item) => (
                    <Link
                        key={item.routeName}
                        href={route(item.routeName)}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[14px] font-bold transition-all ${
                            item.active
                                ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border-b-2 border-blue-700 shadow-[0_8px_18px_-4px_rgba(14,165,233,0.55)] translate-x-0.5'
                                : 'text-slate-700 hover:bg-white/90 hover:text-sky-700 hover:shadow-sm'
                        }`}
                    >
                        <span className="flex items-center gap-3 min-w-0">
                            <NavIcon path={item.icon} />
                            <span className="truncate">{item.name}</span>
                        </span>
                        {item.active && <span className="w-2 h-2 rounded-full bg-white shadow-sm shrink-0" />}
                    </Link>
                ))}
            </div>
        </div>
    );

    const sidebarContent = (
        <div className="flex flex-col h-full bg-gradient-to-b from-sky-100 via-sky-50 to-blue-100/90 text-slate-800 border-r border-sky-200/90 w-72 shadow-[6px_0_24px_-8px_rgba(14,165,233,0.2)]">
            <div className="px-5 py-5 border-b border-sky-200/80 bg-white/50 flex items-center gap-3.5">
                {platform_brand?.logo_path ? (
                    <img src={platform_brand.logo_path} alt="Logo" className="w-10 h-10 rounded-xl object-cover ring-2 ring-sky-200 bg-white shadow-sm" />
                ) : (
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center text-white font-black text-base shadow-[0_6px_16px_-3px_rgba(14,165,233,0.55)] ring-2 ring-white">
                        AI
                    </div>
                )}
                <div className="min-w-0">
                    <div className="text-sm font-black text-slate-900 tracking-tight leading-tight truncate">
                        {platform_brand?.name || 'ChatBot SaaS'}
                    </div>
                    <div className="text-[11px] font-bold text-sky-600 truncate max-w-[165px]">
                        {inTenantWorkspace ? (user?.business?.name || 'Tenant Workspace') : 'Platform Command'}
                    </div>
                </div>
            </div>

            <nav className="flex-1 overflow-y-auto px-3.5 py-5">
                {inTenantWorkspace && renderGroup('Workspace', workspaceNav)}
                {isAdmin && inTenantWorkspace && renderGroup('Administration', adminNav)}
                {isSuperAdmin && !inTenantWorkspace && renderGroup('Super Admin SaaS', superAdminNav)}
            </nav>

            <div className="p-4 border-t border-sky-200/90 bg-white/75 backdrop-blur-sm">
                <div className="flex items-center gap-3 mb-3">
                    {user?.avatar_path ? (
                        <img src={user.avatar_path} alt={user.name} className="w-9 h-9 rounded-full object-cover border-2 border-sky-300 shadow-sm shrink-0" />
                    ) : (
                        <div className="w-9 h-9 rounded-full bg-sky-100 border-2 border-sky-300 text-sky-800 flex items-center justify-center text-xs font-extrabold shrink-0">
                            {initials}
                        </div>
                    )}
                    <div className="min-w-0">
                        <div className="text-xs font-extrabold text-slate-900 truncate">{user?.name}</div>
                        <div className="text-[10px] font-bold text-sky-700 uppercase tracking-wider truncate">
                            {user?.role?.replace('_', ' ')}
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Link
                        href={route('profile.edit')}
                        className="flex-1 text-center text-xs font-bold py-1.5 rounded-lg bg-white text-sky-800 border border-sky-200 hover:bg-sky-50 shadow-sm transition"
                    >
                        Profile
                    </Link>
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="flex-1 text-center text-xs font-bold py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 shadow-sm transition"
                    >
                        Logout
                    </Link>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gradient-to-br from-sky-50/70 via-slate-50 to-blue-50/60 text-slate-900 flex">
            <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
                    <div className="relative z-10">{sidebarContent}</div>
                </div>
            )}

            <div className="flex-1 flex flex-col min-w-0">
                <header className="sticky top-0 z-30 bg-gradient-to-r from-sky-100/90 via-sky-50/95 to-blue-50/90 backdrop-blur-md border-b border-sky-200/90 px-4 sm:px-7 py-3.5 flex items-center justify-between gap-4 shadow-[0_4px_16px_-6px_rgba(14,165,233,0.18)]">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            className="lg:hidden btn-3d-secondary p-2"
                            aria-label="Open Menu"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                        <div className="min-w-0">
                            <h1 className="text-xl font-black text-slate-900 tracking-tight truncate">{title}</h1>
                            {subtitle && <p className="text-xs sm:text-sm font-medium text-slate-500 truncate">{subtitle}</p>}
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {auth?.impersonating && (
                            <Link
                                href={route('impersonate.stop')}
                                method="post"
                                as="button"
                                className="px-3 py-1.5 rounded-lg text-xs font-bold text-amber-800 border border-amber-300 bg-amber-50 hover:bg-amber-100 transition"
                            >
                                ← Return to Admin
                            </Link>
                        )}
                        {isSuperAdmin && user?.business_id && (
                            <Link
                                href={route('admin.tenants.exit')}
                                method="post"
                                as="button"
                                className="px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-800 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 transition"
                            >
                                ← Exit Tenant Workspace
                            </Link>
                        )}
                        {quota && (
                            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white shadow-sm text-xs">
                                <span className="font-extrabold text-sky-400 uppercase tracking-wide">{quota.plan_name}</span>
                                <span className="text-slate-300 font-semibold">
                                    {quota.used} / {quota.limit} msgs ({quota.pct}%)
                                </span>
                            </div>
                        )}
                        <NotificationBell />

                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setProfileMenuOpen((o) => !o)}
                                className="w-9 h-9 rounded-full border-2 border-slate-300 hover:border-indigo-500 bg-slate-100 flex items-center justify-center overflow-hidden shadow-sm transition focus:outline-none"
                                aria-label="Open profile menu"
                            >
                                {user?.avatar_path ? (
                                    <img src={user.avatar_path} alt={user.name} className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-xs font-extrabold text-slate-700">{initials}</span>
                                )}
                            </button>

                            {profileMenuOpen && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setProfileMenuOpen(false)} />
                                    <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden">
                                        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                                            <div className="text-xs font-extrabold text-slate-900 truncate">{user?.name}</div>
                                            <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
                                            <span className="inline-block mt-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                                                {user?.role?.replace('_', ' ')}
                                            </span>
                                        </div>
                                        <div className="p-1.5 space-y-0.5">
                                            <Link
                                                href={route('profile.edit')}
                                                onClick={() => setProfileMenuOpen(false)}
                                                className="block px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
                                            >
                                                My Profile &amp; Branding
                                            </Link>
                                            {isAdmin && inTenantWorkspace && (
                                                <Link
                                                    href={route('settings.index')}
                                                    onClick={() => setProfileMenuOpen(false)}
                                                    className="block px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
                                                >
                                                    Workspace Settings
                                                </Link>
                                            )}
                                            <Link
                                                href={route('logout')}
                                                method="post"
                                                as="button"
                                                className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50"
                                            >
                                                Logout
                                            </Link>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main className={`flex-1 p-4 sm:p-6 w-full mx-auto ${fullWidth ? 'max-w-full' : 'max-w-7xl'}`}>{children}</main>
            </div>
        </div>
    );
}
