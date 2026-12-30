import { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';
import ImagePreviewInput from '@/Components/ImagePreviewInput';

const NAV_ITEMS = [
    { id: 'branding', title: 'Branding & Identity', sub: 'Name · Logo · Favicon · Footer', keywords: 'branding logo favicon support email phone footer' },
    { id: 'sliders', title: 'Landing Sliders', sub: 'Hero Carousel · Headlines · CTAs', keywords: 'sliders hero carousel welcome landing banner' },
    { id: 'ai', title: 'AI Engine & Keys', sub: 'Gemini · OpenAI · Live Key Tester', keywords: 'ai gemini openai model api key test' },
    { id: 'meta', title: 'Meta App & Webhooks', sub: 'App ID · Secret · Verify Token', keywords: 'meta facebook whatsapp instagram webhook oauth secret' },
    { id: 'superpowers', title: 'System & Super Powers', sub: 'Cache · Queue · Broadcast · Maintenance', keywords: 'cache clear retry jobs broadcast notification maintenance registration' },
    { id: 'directory', title: 'Platform Modules', sub: 'Tenants · Plans · Users · Health', keywords: 'tenants plans users analytics system health' },
];

export default function PlatformSettings({ settings, webhookUrl, oauthCallbackUrl, systemStats = {} }) {
    const { flash } = usePage().props;
    const [tab, setTab] = useState('branding');
    const [search, setSearch] = useState('');

    const { data, setData, post, processing, errors } = useForm({
        platform_name: settings?.platform_name || 'ChatBot SaaS',
        logo_url: settings?.logo_path || '',
        logo_file: null,
        favicon_url: settings?.favicon_path || '',
        favicon_file: null,
        sliders: settings?.sliders || [],
        support_email: settings?.support_email || '',
        support_phone: settings?.support_phone || '',
        footer_text: settings?.footer_text || '',
        default_ai_provider: settings?.default_ai_provider || 'gemini',
        default_ai_model: settings?.default_ai_model || 'gemini-3.5-flash-lite',
        gemini_key: '',
        openai_key: '',
        meta_app_id: settings?.meta_app_id || '',
        meta_app_secret: '',
        meta_verify_token: settings?.meta_verify_token || '',
        allow_registration: settings?.allow_registration ?? true,
        maintenance_mode: settings?.maintenance_mode ?? false,
    });

    const broadcastForm = useForm({
        title: '',
        body: '',
    });

    const filteredNav = NAV_ITEMS.filter((item) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
            item.title.toLowerCase().includes(q) ||
            item.sub.toLowerCase().includes(q) ||
            item.keywords.includes(q)
        );
    });

    const addSlide = () => {
        setData('sliders', [
            ...data.sliders,
            { title: '', subtitle: '', cta_text: 'Get Started', cta_url: '/register', image_url: '', is_active: true },
        ]);
    };

    const updateSlide = (idx, field, value) => {
        setData('sliders', data.sliders.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
    };

    const removeSlide = (idx) => {
        setData('sliders', data.sliders.filter((_, i) => i !== idx));
    };

    const submit = (e) => {
        e.preventDefault();
        post(route('admin.settings.update'), {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const sendBroadcast = (e) => {
        e.preventDefault();
        broadcastForm.post(route('admin.broadcast'), {
            preserveScroll: true,
            onSuccess: () => broadcastForm.reset(),
        });
    };

    const currentItem = NAV_ITEMS.find((n) => n.id === tab) || NAV_ITEMS[0];

    return (
        <AppShell title="Platform Settings" subtitle="Global SaaS configuration, AI keys, Meta OAuth, branding & Super Admin controls">
            <Head title="Platform Settings" />

            {flash?.status && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
                    {flash.status}
                </div>
            )}
            {flash?.error && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">
                    {flash.error}
                </div>
            )}

            {/* Search Bar */}
            <div className="mb-5">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        const match = NAV_ITEMS.find((n) =>
                            (n.title + ' ' + n.sub + ' ' + n.keywords).toLowerCase().includes(e.target.value.toLowerCase()),
                        );
                        if (match && e.target.value.trim()) setTab(match.id);
                    }}
                    placeholder="Search platform settings — e.g. 'gemini', 'meta', 'sliders', 'logo', 'broadcast', 'cache'"
                    className="input-3d max-w-4xl bg-white"
                />
            </div>

            <div className="grid lg:grid-cols-12 gap-6 max-w-6xl items-start">
                {/* Left Sidebar Navigation */}
                <div className="lg:col-span-4 card-3d p-3">
                    <div className="px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Platform Admin</div>
                    <div className="space-y-1">
                        {filteredNav.map((item) => {
                            const active = tab === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setTab(item.id)}
                                    className={`w-full text-left px-3.5 py-3 rounded-xl flex items-center justify-between gap-2 transition ${
                                        active
                                            ? 'bg-indigo-50 border border-indigo-200 text-indigo-950'
                                            : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <div className={`text-xs font-extrabold truncate ${active ? 'text-indigo-800' : 'text-slate-900'}`}>
                                            {item.title}
                                        </div>
                                        <div className="text-[11px] text-slate-500 truncate">{item.sub}</div>
                                    </div>
                                    <span className={`text-sm font-bold ${active ? 'text-indigo-700' : 'text-slate-400'}`}>›</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Right Detail Panel */}
                <div className="lg:col-span-8 space-y-5">
                    <form onSubmit={submit} className="card-3d p-6 space-y-5">
                        <div className="pb-4 border-b border-slate-100 flex items-center justify-between gap-3">
                            <div>
                                <h2 className="text-base font-extrabold text-slate-900">{currentItem.title}</h2>
                                <p className="text-xs text-slate-500 mt-0.5">{currentItem.sub}</p>
                            </div>
                            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-900 text-white">Super Admin</span>
                        </div>

                        {tab === 'branding' && (
                            <div className="space-y-4">
                                <div className="grid sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">Platform Name</label>
                                        <input type="text" value={data.platform_name} onChange={(e) => setData('platform_name', e.target.value)} className="input-3d" required />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">Support Email</label>
                                        <input type="email" value={data.support_email} onChange={(e) => setData('support_email', e.target.value)} placeholder="support@yourdomain.com" className="input-3d" />
                                    </div>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">Support Phone / WhatsApp</label>
                                        <input type="text" value={data.support_phone} onChange={(e) => setData('support_phone', e.target.value)} placeholder="+880 1700-000000" className="input-3d" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">Footer Copyright Text</label>
                                        <input type="text" value={data.footer_text} onChange={(e) => setData('footer_text', e.target.value)} placeholder="© 2026 ChatBot SaaS" className="input-3d" />
                                    </div>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                        <span className="block text-xs font-extrabold text-slate-800">Platform Logo</span>
                                        <ImagePreviewInput
                                            file={data.logo_file}
                                            currentUrl={data.logo_url}
                                            onChange={(f) => setData('logo_file', f)}
                                            rounded="rounded-lg"
                                            sizeClass="w-10 h-10"
                                            alt="Logo"
                                            placeholder="Logo"
                                        />
                                        <input type="text" value={data.logo_url} onChange={(e) => setData('logo_url', e.target.value)} placeholder="Or paste Logo URL" className="input-3d text-xs" />
                                    </div>
                                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                        <span className="block text-xs font-extrabold text-slate-800">Browser Favicon</span>
                                        <ImagePreviewInput
                                            file={data.favicon_file}
                                            currentUrl={data.favicon_url}
                                            onChange={(f) => setData('favicon_file', f)}
                                            accept=".png,.ico,.svg,.jpg,.jpeg,.webp"
                                            rounded="rounded"
                                            sizeClass="w-9 h-9"
                                            alt="Favicon"
                                            placeholder="Icon"
                                        />
                                        <input type="text" value={data.favicon_url} onChange={(e) => setData('favicon_url', e.target.value)} placeholder="Or paste Favicon URL" className="input-3d text-xs" />
                                    </div>
                                </div>
                            </div>
                        )}

                        {tab === 'sliders' && (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-slate-600">Slides shown on your public landing page (/).</span>
                                    <button type="button" onClick={addSlide} className="btn-3d-secondary px-3 py-1.5 text-xs">+ Add Slide</button>
                                </div>
                                {data.sliders.length === 0 ? (
                                    <p className="text-sm text-slate-500 py-4 text-center">No slides added yet.</p>
                                ) : (
                                    <div className="space-y-3">
                                        {data.sliders.map((slide, idx) => (
                                            <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-extrabold text-indigo-700">Slide #{idx + 1}</span>
                                                    <div className="flex items-center gap-3">
                                                        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                                                            <input type="checkbox" checked={!!slide.is_active} onChange={(e) => updateSlide(idx, 'is_active', e.target.checked)} />
                                                            Active
                                                        </label>
                                                        <button type="button" onClick={() => removeSlide(idx)} className="text-xs font-bold text-rose-600">Remove</button>
                                                    </div>
                                                </div>
                                                <div className="grid sm:grid-cols-2 gap-2.5">
                                                    <input type="text" value={slide.title} onChange={(e) => updateSlide(idx, 'title', e.target.value)} placeholder="Slide Headline" className="input-3d text-xs" />
                                                    <input type="text" value={slide.image_url} onChange={(e) => updateSlide(idx, 'image_url', e.target.value)} placeholder="Banner Image URL (optional)" className="input-3d text-xs" />
                                                </div>
                                                <textarea rows={2} value={slide.subtitle} onChange={(e) => updateSlide(idx, 'subtitle', e.target.value)} placeholder="Subtitle" className="input-3d text-xs" />
                                                <div className="grid sm:grid-cols-2 gap-2.5">
                                                    <input type="text" value={slide.cta_text} onChange={(e) => updateSlide(idx, 'cta_text', e.target.value)} placeholder="Button Text" className="input-3d text-xs" />
                                                    <input type="text" value={slide.cta_url} onChange={(e) => updateSlide(idx, 'cta_url', e.target.value)} placeholder="Button Link (/register)" className="input-3d text-xs" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {tab === 'ai' && (
                            <div className="space-y-4">
                                <div className="grid sm:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">Default Provider</label>
                                        <select value={data.default_ai_provider} onChange={(e) => setData('default_ai_provider', e.target.value)} className="input-3d">
                                            <option value="gemini">Google Gemini</option>
                                            <option value="openai">OpenAI</option>
                                        </select>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-bold text-slate-700 mb-1">Default Model</label>
                                        <input type="text" value={data.default_ai_model} onChange={(e) => setData('default_ai_model', e.target.value)} className="input-3d" required />
                                    </div>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                            Global Gemini API Key {settings?.has_gemini_key ? '(Saved — leave blank to keep)' : ''}
                                        </label>
                                        <input type="password" autoComplete="new-password" value={data.gemini_key} onChange={(e) => setData('gemini_key', e.target.value)} placeholder="AIza..." className="input-3d" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                            Global OpenAI API Key {settings?.has_openai_key ? '(Saved — leave blank to keep)' : ''}
                                        </label>
                                        <input type="password" autoComplete="new-password" value={data.openai_key} onChange={(e) => setData('openai_key', e.target.value)} placeholder="sk-..." className="input-3d" />
                                    </div>
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                                    <div className="text-xs text-slate-600">
                                        Save your key first, then test live connectivity with Gemini / OpenAI.
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => router.post(route('admin.settings.test-ai'), {}, { preserveScroll: true })}
                                        className="btn-3d-secondary px-3.5 py-2 text-xs text-indigo-700"
                                    >
                                        ⚡ Test Saved AI Key
                                    </button>
                                </div>
                            </div>
                        )}

                        {tab === 'meta' && (
                            <div className="space-y-4">
                                <div className="grid sm:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">Meta App ID</label>
                                        <input type="text" value={data.meta_app_id} onChange={(e) => setData('meta_app_id', e.target.value)} placeholder="1631057634957956" className="input-3d" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                            Meta App Secret {settings?.has_meta_secret ? '(Saved)' : ''}
                                        </label>
                                        <input type="password" autoComplete="new-password" value={data.meta_app_secret} onChange={(e) => setData('meta_app_secret', e.target.value)} className="input-3d" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">Webhook Verify Token</label>
                                        <input type="text" value={data.meta_verify_token} onChange={(e) => setData('meta_verify_token', e.target.value)} className="input-3d" />
                                    </div>
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                                    <div><strong>Webhook Callback URL:</strong> <code className="text-indigo-700">{webhookUrl}</code></div>
                                    <div><strong>OAuth Redirect URI:</strong> <code className="text-indigo-700">{oauthCallbackUrl}</code></div>
                                </div>
                            </div>
                        )}

                        {tab === 'superpowers' && (
                            <div className="space-y-4">
                                <div className="grid sm:grid-cols-3 gap-3">
                                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                        <div className="text-[11px] font-bold text-slate-500 uppercase">Active Tenants</div>
                                        <div className="text-xl font-black text-slate-900 mt-0.5">{systemStats.active_tenants ?? 0}</div>
                                    </div>
                                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                        <div className="text-[11px] font-bold text-slate-500 uppercase">Pending Queue</div>
                                        <div className="text-xl font-black text-indigo-700 mt-0.5">{systemStats.pending_jobs ?? 0}</div>
                                    </div>
                                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                        <div className="text-[11px] font-bold text-slate-500 uppercase">Failed Jobs</div>
                                        <div className="text-xl font-black text-rose-700 mt-0.5">{systemStats.failed_jobs ?? 0}</div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2.5">
                                    <button type="button" onClick={() => router.post(route('admin.settings.clear-cache'), {}, { preserveScroll: true })} className="btn-3d-secondary px-3.5 py-2 text-xs">
                                        🧹 Clear All Caches
                                    </button>
                                    <button type="button" onClick={() => router.post(route('admin.system.retry'), {}, { preserveScroll: true })} className="btn-3d-secondary px-3.5 py-2 text-xs text-emerald-700">
                                        ↻ Retry Failed Jobs ({systemStats.failed_jobs ?? 0})
                                    </button>
                                    <button type="button" onClick={() => router.post(route('admin.system.flush'), {}, { preserveScroll: true })} className="btn-3d-secondary px-3.5 py-2 text-xs text-rose-700">
                                        🗑 Flush Failed Jobs
                                    </button>
                                </div>

                                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-700">
                                        <input type="checkbox" checked={data.allow_registration} onChange={(e) => setData('allow_registration', e.target.checked)} className="rounded border-slate-300 text-indigo-600" />
                                        Allow New Business Self-Registration on Landing Page
                                    </label>
                                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-sm font-bold text-rose-800">
                                        <input type="checkbox" checked={data.maintenance_mode} onChange={(e) => setData('maintenance_mode', e.target.checked)} className="rounded border-slate-300 text-rose-600" />
                                        Enable Platform Maintenance Banner Mode
                                    </label>
                                </div>
                            </div>
                        )}

                        {tab === 'directory' && (
                            <div className="grid sm:grid-cols-2 gap-3">
                                {[
                                    { label: 'Tenant Businesses', desc: 'Create, edit, suspend & enter workspaces', href: route('admin.tenants.index') },
                                    { label: 'SaaS Plans', desc: 'Manage pricing tiers, limits & features', href: route('admin.plans.index') },
                                    { label: 'Global Users', desc: 'Edit users, avatars, roles & active status', href: route('admin.users.index') },
                                    { label: 'System & Queue Health', desc: 'Inspect failed jobs & worker status', href: route('admin.system.index') },
                                ].map((m) => (
                                    <Link key={m.label} href={m.href} className="p-4 rounded-xl border border-slate-200 hover:border-indigo-400 flex items-center justify-between transition">
                                        <div>
                                            <div className="text-sm font-extrabold text-slate-900">{m.label}</div>
                                            <div className="text-xs text-slate-500">{m.desc}</div>
                                        </div>
                                        <span className="text-indigo-600 font-bold">→</span>
                                    </Link>
                                ))}
                            </div>
                        )}

                        {Object.keys(errors).length > 0 && <div className="text-xs font-bold text-rose-600">{Object.values(errors).join(' ')}</div>}

                        {['branding', 'sliders', 'ai', 'meta', 'superpowers'].includes(tab) && (
                            <div className="pt-2 border-t border-slate-100">
                                <button type="submit" disabled={processing} className="btn-3d px-6 py-2.5 text-sm">
                                    {processing ? 'Saving...' : 'Save Global Platform Settings'}
                                </button>
                            </div>
                        )}
                    </form>

                    {/* Broadcast Notification Super Power */}
                    {tab === 'superpowers' && (
                        <form onSubmit={sendBroadcast} className="card-3d p-6 space-y-4 border-t-4 border-t-indigo-600">
                            <div>
                                <h3 className="text-sm font-extrabold text-slate-900">📢 Broadcast System Alert to All Active Tenants</h3>
                                <p className="text-xs text-slate-500">Sends an instant notification to every active tenant's notification bell.</p>
                            </div>
                            <input
                                type="text"
                                value={broadcastForm.data.title}
                                onChange={(e) => broadcastForm.setData('title', e.target.value)}
                                placeholder="Announcement title (e.g. Scheduled Maintenance Tonight)"
                                className="input-3d text-sm"
                                required
                            />
                            <textarea
                                rows={2}
                                value={broadcastForm.data.body}
                                onChange={(e) => broadcastForm.setData('body', e.target.value)}
                                placeholder="Write your message to all business workspaces..."
                                className="input-3d text-sm"
                                required
                            />
                            <button type="submit" disabled={broadcastForm.processing} className="btn-3d px-5 py-2 text-xs">
                                {broadcastForm.processing ? 'Sending...' : 'Send Global Broadcast'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </AppShell>
    );
}
