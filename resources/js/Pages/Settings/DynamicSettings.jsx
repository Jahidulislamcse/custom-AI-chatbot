import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

const NAV_ITEMS = [
    { id: 'ai', title: 'General & AI', sub: 'Provider · Model · System Prompt', keywords: 'ai model provider gemini openai prompt api key' },
    { id: 'widget', title: 'Widget & Appearance', sub: 'Title · Color · Bot Avatar · Quick Replies', keywords: 'widget color title avatar logo quick replies' },
    { id: 'leads', title: 'Lead Capture & Messages', sub: 'Auto-Capture · Welcome · Offline', keywords: 'lead capture welcome fallback offline message pipeline' },
    { id: 'notifications', title: 'Notifications', sub: 'Sound Chime · Email Alerts', keywords: 'notifications sound chime email handover alert' },
    { id: 'integrations', title: 'Integrations & API', sub: 'Channels · Webhooks · Widget Embed', keywords: 'integrations webhooks meta facebook instagram whatsapp api token widget' },
    { id: 'team', title: 'Team & Roles', sub: 'Team Members · Agent Access', keywords: 'team agents roles permissions' },
    { id: 'billing', title: 'Billing & Plan', sub: 'My Plan · Monthly Quota', keywords: 'billing plan subscription quota upgrade' },
];

export default function DynamicSettings({ settings, widgetKey, webhookUrl }) {
    const [tab, setTab] = useState('ai');
    const [search, setSearch] = useState('');

    const { data, setData, post, processing, recentlySuccessful, errors } = useForm({
        ai_provider: settings.ai_provider || 'gemini',
        ai_model: settings.ai_model || 'gemini-3.5-flash-lite',
        api_key: '',
        system_prompt: settings.system_prompt || '',
        welcome_message: settings.welcome_message || '',
        fallback_message: settings.fallback_message || '',
        offline_message: settings.offline_message || '',
        widget_title: settings.widget_title || 'Chat with us',
        widget_color: settings.widget_color || '#0ea5e9',
        bot_avatar_url: settings.bot_avatar_path || '',
        bot_avatar_file: null,
        quick_replies_text: (settings.quick_replies || []).join('\n'),
        lead_collection_enabled: !!settings.lead_collection_enabled,
        notify_sound: !!settings.notify_sound,
        notify_email: !!settings.notify_email,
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

    const submit = (e) => {
        e.preventDefault();
        post(route('settings.update'), {
            forceFormData: true,
            data: {
                ...data,
                quick_replies: data.quick_replies_text.split('\n').map((q) => q.trim()).filter(Boolean),
            },
        });
    };

    const currentItem = NAV_ITEMS.find((n) => n.id === tab) || NAV_ITEMS[0];

    return (
        <AppShell title="Settings" subtitle="Workspace configuration, AI engine, channels, notifications and developer access">
            <Head title="Settings" />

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
                    placeholder="Search settings — e.g. 'ai model', 'widget', 'notifications', 'webhooks', 'billing'"
                    className="input-3d max-w-4xl bg-white"
                />
            </div>

            <div className="grid lg:grid-cols-12 gap-6 max-w-6xl items-start">
                {/* Left Sidebar Navigation */}
                <div className="lg:col-span-4 card-3d p-3">
                    <div className="px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Workspace</div>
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
                                            ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                                            : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <div className={`text-xs font-extrabold truncate ${active ? 'text-emerald-800' : 'text-slate-900'}`}>
                                            {item.title}
                                        </div>
                                        <div className="text-[11px] text-slate-500 truncate">{item.sub}</div>
                                    </div>
                                    <span className={`text-sm font-bold ${active ? 'text-emerald-700' : 'text-slate-400'}`}>›</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Right Settings Detail Panel */}
                <form onSubmit={submit} className="lg:col-span-8 card-3d p-6 space-y-5">
                    <div className="pb-4 border-b border-slate-100 flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-extrabold text-slate-900">{currentItem.title}</h2>
                            <p className="text-xs text-slate-500 mt-0.5">{currentItem.sub}</p>
                        </div>
                        {recentlySuccessful && <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">✓ Saved</span>}
                    </div>

                    {tab === 'ai' && (
                        <div className="space-y-4">
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">AI Provider</label>
                                    <select value={data.ai_provider} onChange={(e) => setData('ai_provider', e.target.value)} className="input-3d">
                                        <option value="gemini">Google Gemini</option>
                                        <option value="openai">OpenAI</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Model Name</label>
                                    <input type="text" value={data.ai_model} onChange={(e) => setData('ai_model', e.target.value)} className="input-3d" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Custom Tenant API Key {settings.has_custom_api_key ? '(Saved — leave blank to keep)' : '(Optional — uses platform key if blank)'}
                                </label>
                                <input type="password" value={data.api_key} onChange={(e) => setData('api_key', e.target.value)} placeholder="Paste API key to override" className="input-3d" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">System Prompt / AI Persona</label>
                                <textarea rows={4} value={data.system_prompt} onChange={(e) => setData('system_prompt', e.target.value)} className="input-3d" />
                            </div>
                        </div>
                    )}

                    {tab === 'widget' && (
                        <div className="space-y-4">
                            <div className="grid sm:grid-cols-2 gap-4 items-end">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Widget Title</label>
                                    <input type="text" value={data.widget_title} onChange={(e) => setData('widget_title', e.target.value)} className="input-3d" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Theme Color</label>
                                    <div className="flex items-center gap-3">
                                        <input type="color" value={data.widget_color} onChange={(e) => setData('widget_color', e.target.value)} className="h-10 w-16 rounded-xl bg-white border border-slate-200 p-1" />
                                        <span className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white" style={{ backgroundColor: data.widget_color }}>
                                            {data.widget_title}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Chatbot Avatar / Logo</label>
                                    <div className="flex items-center gap-3 mb-2">
                                        {data.bot_avatar_url && <img src={data.bot_avatar_url} alt="Bot Avatar" className="w-10 h-10 rounded-full object-cover border border-slate-300" />}
                                        <input type="file" accept="image/*" onChange={(e) => setData('bot_avatar_file', e.target.files[0])} className="text-xs text-slate-600" />
                                    </div>
                                    <input type="text" value={data.bot_avatar_url} onChange={(e) => setData('bot_avatar_url', e.target.value)} placeholder="Or paste Avatar URL" className="input-3d text-xs" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Quick Reply Starter Prompts (one per line)</label>
                                    <textarea rows={3} value={data.quick_replies_text} onChange={(e) => setData('quick_replies_text', e.target.value)} placeholder={"Pricing & Plans\nBook a Demo\nTalk to Human Agent"} className="input-3d text-xs" />
                                </div>
                            </div>
                        </div>
                    )}

                    {tab === 'leads' && (
                        <div className="space-y-4">
                            <label className="flex items-center gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800">
                                <input type="checkbox" checked={data.lead_collection_enabled} onChange={(e) => setData('lead_collection_enabled', e.target.checked)} className="rounded border-slate-300 text-emerald-600" />
                                Enable Automated AI Lead Capture (Name, Phone, Email &amp; Inquiry)
                            </label>
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Welcome Message</label>
                                    <input type="text" value={data.welcome_message} onChange={(e) => setData('welcome_message', e.target.value)} className="input-3d" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Fallback Message</label>
                                    <input type="text" value={data.fallback_message} onChange={(e) => setData('fallback_message', e.target.value)} className="input-3d" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">Offline / After-Hours Message</label>
                                <input type="text" value={data.offline_message} onChange={(e) => setData('offline_message', e.target.value)} placeholder="We are currently offline. Leave your phone/email and we will reply ASAP." className="input-3d" />
                            </div>
                        </div>
                    )}

                    {tab === 'notifications' && (
                        <div className="space-y-3">
                            <label className="flex items-center gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700">
                                <input type="checkbox" checked={data.notify_sound} onChange={(e) => setData('notify_sound', e.target.checked)} className="rounded border-slate-300 text-emerald-600" />
                                Play subtle sound chime on incoming Handover &amp; New Lead alerts
                            </label>
                            <label className="flex items-center gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700">
                                <input type="checkbox" checked={data.notify_email} onChange={(e) => setData('notify_email', e.target.checked)} className="rounded border-slate-300 text-emerald-600" />
                                Send email alert on urgent Human Handover requests
                            </label>
                        </div>
                    )}

                    {tab === 'integrations' && (
                        <div className="space-y-3">
                            <Link href={route('channels.index')} className="p-4 rounded-xl border border-slate-200 hover:border-indigo-400 flex items-center justify-between transition">
                                <div>
                                    <div className="text-sm font-extrabold text-slate-900">Omnichannel Connections (Messenger, Instagram &amp; WhatsApp)</div>
                                    <div className="text-xs text-slate-500">1-Click Meta OAuth and channel token management</div>
                                </div>
                                <span className="text-indigo-600 font-bold">→</span>
                            </Link>
                            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
                                <div className="text-xs font-extrabold text-slate-800">Meta Webhook Endpoint</div>
                                <code className="text-xs text-indigo-700 break-all">{webhookUrl}</code>
                            </div>
                            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
                                <div className="text-xs font-extrabold text-slate-800">Website Widget Key</div>
                                <code className="text-xs text-slate-700 break-all">{widgetKey}</code>
                            </div>
                        </div>
                    )}

                    {tab === 'team' && (
                        <Link href={route('team.index')} className="p-4 rounded-xl border border-slate-200 hover:border-indigo-400 flex items-center justify-between transition">
                            <div>
                                <div className="text-sm font-extrabold text-slate-900">Manage Team &amp; Human Support Agents</div>
                                <div className="text-xs text-slate-500">Invite agents, manage roles &amp; impersonate for QA</div>
                            </div>
                            <span className="text-indigo-600 font-bold">Open Team →</span>
                        </Link>
                    )}

                    {tab === 'billing' && (
                        <Link href={route('billing.index')} className="p-4 rounded-xl border border-slate-200 hover:border-indigo-400 flex items-center justify-between transition">
                            <div>
                                <div className="text-sm font-extrabold text-slate-900">Subscription Plan &amp; Monthly Quota</div>
                                <div className="text-xs text-slate-500">Inspect active plan limits and monthly usage</div>
                            </div>
                            <span className="text-indigo-600 font-bold">Open Billing →</span>
                        </Link>
                    )}

                    {Object.keys(errors).length > 0 && <div className="text-xs font-bold text-rose-600">{Object.values(errors).join(' ')}</div>}

                    {['ai', 'widget', 'leads', 'notifications'].includes(tab) && (
                        <div className="pt-2 border-t border-slate-100">
                            <button type="submit" disabled={processing} className="btn-3d px-5 py-2.5 text-sm disabled:opacity-50">
                                {processing ? 'Saving...' : 'Save Settings'}
                            </button>
                        </div>
                    )}
                </form>
            </div>
        </AppShell>
    );
}
