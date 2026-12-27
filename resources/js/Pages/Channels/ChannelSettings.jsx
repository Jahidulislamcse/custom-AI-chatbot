import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

const PLATFORMS = [
    { id: 'messenger', label: 'Facebook Messenger', idLabel: 'Facebook Page ID', placeholder: 'e.g., 104829104912' },
    { id: 'instagram', label: 'Instagram DM', idLabel: 'Instagram Account ID', placeholder: 'e.g., 17841400123456' },
    { id: 'whatsapp', label: 'WhatsApp Business', idLabel: 'WhatsApp Phone Number ID', placeholder: 'e.g., 389104918273' },
];

export default function ChannelSettings({ widgetKey, connections = [], webhookUrl, oauthCallbackUrl, metaOAuthReady = false }) {
    const { flash } = usePage().props;
    const [copied, setCopied] = useState(false);
    const [contactTab, setContactTab] = useState('html');
    const [copiedContact, setCopiedContact] = useState(false);
    const [testContactStatus, setTestContactStatus] = useState('');
    const [previewOpen, setPreviewOpen] = useState(true);
    const [showManual, setShowManual] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState('');
    const [editToken, setEditToken] = useState('');
    const snippet = `<script src="${window.location.origin}/widget.js" data-key="${widgetKey || 'YOUR_WIDGET_KEY'}" async></script>`;
    const contactEndpoint = `${window.location.origin}/api/widget/${widgetKey || 'YOUR_WIDGET_KEY'}/contact`;
    const htmlContactSnippet = `<form action="${contactEndpoint}" method="POST">
  <input type="text" name="name" placeholder="Your Name" required />
  <input type="email" name="email" placeholder="Email Address" />
  <input type="text" name="phone" placeholder="Phone Number" />
  <input type="text" name="subject" placeholder="Subject" />
  <textarea name="message" placeholder="Your Message" required></textarea>
  <input type="hidden" name="redirect_to" value="https://yourwebsite.com/thank-you" />
  <button type="submit">Send Message</button>
</form>`;
    const jsContactSnippet = `fetch("${contactEndpoint}", {
  method: "POST",
  headers: { "Content-Type": "application/json", "Accept": "application/json" },
  body: JSON.stringify({
    name: "Rahim Uddin",
    email: "rahim@example.com",
    phone: "01712345678",
    subject: "Pricing Inquiry",
    message: "Please share your packages."
  })
}).then(r => r.json()).then(console.log);`;

    const { data, setData, post, processing, reset, errors } = useForm({
        channel: 'messenger',
        external_account_id: '',
        account_name: '',
        access_token: '',
    });

    const activePlatform = PLATFORMS.find((p) => p.id === data.channel) || PLATFORMS[0];

    const copySnippet = () => {
        navigator.clipboard?.writeText(snippet);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const copyContactCode = (text) => {
        navigator.clipboard?.writeText(text);
        setCopiedContact(true);
        setTimeout(() => setCopiedContact(false), 2000);
    };

    const sendTestContact = async () => {
        setTestContactStatus('Sending...');
        try {
            const res = await fetch(contactEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    name: 'Website Test Visitor',
                    email: 'visitor@example.com',
                    phone: '+8801712345678',
                    subject: 'Contact Page Test',
                    message: 'Hello! Testing website contact form connection.',
                }),
            });
            const payload = await res.json();
            if (res.ok && payload.ok) {
                setTestContactStatus(`Saved! Check Live Inbox (#${payload.conversation_id}) & Lead CRM (#${payload.lead_id}).`);
            } else {
                setTestContactStatus(payload?.message || 'Test failed.');
            }
        } catch {
            setTestContactStatus('Network error while testing contact endpoint.');
        }
    };

    const connectChannel = (e) => {
        e.preventDefault();
        post(route('channels.store'), {
            onSuccess: () => reset('external_account_id', 'account_name', 'access_token'),
        });
    };

    const startEdit = (conn) => {
        setEditingId(conn.id);
        setEditName(conn.account_name || '');
        setEditToken('');
    };

    const saveEdit = (e, id) => {
        e.preventDefault();
        router.put(route('channels.update', id), {
            account_name: editName,
            access_token: editToken || null,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setEditingId(null);
                setEditToken('');
            },
        });
    };

    return (
        <AppShell title="Channels & Website Widget" subtitle="Connect Website Widget, Facebook Messenger, Instagram DM & WhatsApp Business">
            <Head title="Channels & Widget" />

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

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    {/* Website Widget */}
                    <div className="card-3d p-6">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <h2 className="text-base font-extrabold text-slate-900">1. Website Chat Widget Embed Code</h2>
                            <button type="button" onClick={copySnippet} className="btn-3d px-3.5 py-1.5 text-xs">
                                {copied ? '✓ Copied!' : 'Copy Script'}
                            </button>
                        </div>
                        <p className="text-xs text-slate-600 mb-3">Paste this snippet before &lt;/body&gt; on your website:</p>
                        <pre className="p-3.5 rounded-xl bg-slate-900 text-xs text-sky-300 overflow-x-auto shadow-inner">{snippet}</pre>
                    </div>

                    {/* Website Contact Page / Form Connection */}
                    <div className="card-3d p-6 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h2 className="text-base font-extrabold text-slate-900">2. Website Contact Page / Form Connection</h2>
                                <p className="text-xs text-slate-600 mt-0.5">
                                    Connect any website Contact Us form directly to Live Inbox &amp; Lead CRM.
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setContactTab('html')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${contactTab === 'html' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}
                                >
                                    HTML Form
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setContactTab('js')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${contactTab === 'js' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}
                                >
                                    JS Fetch / API
                                </button>
                                <button
                                    type="button"
                                    onClick={() => copyContactCode(contactTab === 'html' ? htmlContactSnippet : jsContactSnippet)}
                                    className="btn-3d px-3 py-1 text-xs"
                                >
                                    {copiedContact ? '✓ Copied!' : 'Copy Code'}
                                </button>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                            <span className="font-mono text-slate-700 truncate">POST {contactEndpoint}</span>
                            <button type="button" onClick={sendTestContact} className="text-indigo-600 hover:underline font-bold shrink-0">
                                Send Test Submission
                            </button>
                        </div>
                        {testContactStatus && (
                            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                                {testContactStatus}
                            </p>
                        )}
                        <pre className="p-3.5 rounded-xl bg-slate-900 text-xs text-emerald-300 overflow-x-auto shadow-inner">
                            {contactTab === 'html' ? htmlContactSnippet : jsContactSnippet}
                        </pre>
                    </div>

                    {/* Easy 1-Click Social Connect + Manual Fallback */}
                    <div className="card-3d p-6 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h2 className="text-base font-extrabold text-slate-900">3. Connect Facebook, Instagram &amp; WhatsApp</h2>
                                <p className="text-xs text-slate-600 mt-0.5">
                                    Use 1-Click Connect for Facebook Pages &amp; linked Instagram Business accounts, or expand Manual Setup for WhatsApp / custom tokens.
                                </p>
                            </div>
                            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-sky-100 text-sky-700">
                                Webhook: {webhookUrl}
                            </span>
                        </div>

                        {/* 1-Click OAuth Cards for Messenger, Instagram & WhatsApp */}
                        <div className="grid sm:grid-cols-3 gap-3">
                            <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 flex flex-col justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="w-7 h-7 rounded-lg bg-[#0084ff] text-white flex items-center justify-center text-xs font-black">f</span>
                                        <span className="text-sm font-extrabold text-slate-900">Facebook Messenger</span>
                                    </div>
                                    <p className="text-xs text-slate-600">
                                        1-click Page login. Also connects any linked Instagram Business account.
                                    </p>
                                </div>
                                <a
                                    href={route('channels.meta.redirect', { channel: 'messenger' })}
                                    className={`w-full text-center py-2 px-3 rounded-xl text-xs font-bold text-white bg-[#0084ff] hover:bg-[#0073e6] shadow-sm transition ${!metaOAuthReady ? 'opacity-80' : ''}`}
                                >
                                    1-Click Connect Facebook
                                </a>
                            </div>

                            <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 via-pink-50 to-amber-50 border border-pink-200 flex flex-col justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#833ab4] via-[#fd1d1d] to-[#fcb045] text-white flex items-center justify-center text-xs font-black">IG</span>
                                        <span className="text-sm font-extrabold text-slate-900">Instagram DM</span>
                                    </div>
                                    <p className="text-xs text-slate-600">
                                        1-click OAuth for Instagram Business / Creator DMs linked to your Page.
                                    </p>
                                </div>
                                <a
                                    href={route('channels.meta.redirect', { channel: 'instagram' })}
                                    className={`w-full text-center py-2 px-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#833ab4] to-[#e1306c] hover:brightness-105 shadow-sm transition ${!metaOAuthReady ? 'opacity-80' : ''}`}
                                >
                                    1-Click Connect Instagram
                                </a>
                            </div>

                            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 flex flex-col justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="w-7 h-7 rounded-lg bg-[#25D366] text-white flex items-center justify-center text-xs font-black">WA</span>
                                        <span className="text-sm font-extrabold text-slate-900">WhatsApp Business</span>
                                    </div>
                                    <p className="text-xs text-slate-600">
                                        1-click Cloud API connect to auto-import your WhatsApp Business number(s).
                                    </p>
                                </div>
                                <a
                                    href={route('channels.meta.redirect', { channel: 'whatsapp' })}
                                    className={`w-full text-center py-2 px-3 rounded-xl text-xs font-bold text-white bg-[#128C7E] hover:bg-[#075E54] shadow-sm transition ${!metaOAuthReady ? 'opacity-80' : ''}`}
                                >
                                    1-Click Connect WhatsApp
                                </a>
                            </div>
                        </div>

                        {oauthCallbackUrl && (
                            <p className="text-[11px] text-slate-500 break-all">
                                OAuth Redirect URI (for Meta App Settings): <code className="font-semibold text-slate-700">{oauthCallbackUrl}</code>
                            </p>
                        )}

                        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                            <span className="text-xs font-bold text-slate-500">Need WhatsApp Business or manual Page ID / Token entry?</span>
                            <button
                                type="button"
                                onClick={() => setShowManual((v) => !v)}
                                className="btn-3d-secondary px-3 py-1.5 text-xs"
                            >
                                {showManual ? 'Hide Manual Setup' : 'Open Manual / WhatsApp Setup'}
                            </button>
                        </div>

                        {showManual && (
                            <form onSubmit={connectChannel} autoComplete="off" className="space-y-4 pt-2 border-t border-slate-100">
                                <div className="flex flex-wrap gap-2">
                                    {PLATFORMS.map((p) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => setData('channel', p.id)}
                                            className={`px-3.5 py-2 text-xs ${data.channel === p.id ? 'btn-3d' : 'btn-3d-secondary'}`}
                                        >
                                            {p.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="grid sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">Account / Display Name</label>
                                        <input
                                            type="text"
                                            name="account_display_name"
                                            autoComplete="off"
                                            value={data.account_name}
                                            onChange={(e) => setData('account_name', e.target.value)}
                                            placeholder={`e.g., My ${activePlatform.label}`}
                                            className="input-3d"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">{activePlatform.idLabel}</label>
                                        <input
                                            type="text"
                                            name="meta_external_id"
                                            autoComplete="off"
                                            value={data.external_account_id}
                                            onChange={(e) => setData('external_account_id', e.target.value)}
                                            placeholder={activePlatform.placeholder}
                                            className="input-3d"
                                            required
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Access Token (Encrypted in DB)</label>
                                    <input
                                        type="password"
                                        name="meta_access_token"
                                        autoComplete="new-password"
                                        value={data.access_token}
                                        onChange={(e) => setData('access_token', e.target.value)}
                                        placeholder="EAA..."
                                        className="input-3d"
                                        required
                                    />
                                </div>

                                {Object.keys(errors).length > 0 && <div className="text-xs font-bold text-rose-600">{Object.values(errors).join(' ')}</div>}

                                <button type="submit" disabled={processing} className="btn-3d px-5 py-2.5 text-sm">
                                    {processing ? 'Connecting...' : `Save & Connect ${activePlatform.label}`}
                                </button>
                            </form>
                        )}
                    </div>

                    {/* Connected Social Accounts List */}
                    <div className="card-3d p-6">
                        <h2 className="text-base font-extrabold text-slate-900 mb-3">Connected Channels ({connections.length})</h2>
                        {connections.length === 0 ? (
                            <p className="text-sm text-slate-500">No Messenger, Instagram, or WhatsApp accounts connected yet.</p>
                        ) : (
                            <div className="space-y-3">
                                {connections.map((c) => (
                                    <div key={c.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-extrabold text-slate-900">{c.account_name || c.channel}</span>
                                                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">{c.channel}</span>
                                                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${c.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                                                        {c.is_active ? 'Active' : 'Paused'}
                                                    </span>
                                                </div>
                                                <div className="text-xs text-slate-500 mt-0.5">ID: {c.external_account_id}</div>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => (editingId === c.id ? setEditingId(null) : startEdit(c))}
                                                    className="btn-3d-secondary px-3 py-1.5 text-xs"
                                                >
                                                    {editingId === c.id ? 'Cancel' : 'Edit'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => router.post(route('channels.toggle', c.id))}
                                                    className="btn-3d-secondary px-3 py-1.5 text-xs"
                                                >
                                                    {c.is_active ? 'Pause' : 'Activate'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => router.delete(route('channels.destroy', c.id))}
                                                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200"
                                                >
                                                    Disconnect
                                                </button>
                                            </div>
                                        </div>

                                        {editingId === c.id && (
                                            <form onSubmit={(e) => saveEdit(e, c.id)} className="pt-2 border-t border-slate-200 grid sm:grid-cols-3 gap-2.5 items-end">
                                                <div>
                                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Display Name</label>
                                                    <input
                                                        type="text"
                                                        value={editName}
                                                        onChange={(e) => setEditName(e.target.value)}
                                                        className="input-3d text-xs"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">New Access Token (optional)</label>
                                                    <input
                                                        type="password"
                                                        autoComplete="new-password"
                                                        value={editToken}
                                                        onChange={(e) => setEditToken(e.target.value)}
                                                        placeholder="Leave blank to keep existing"
                                                        className="input-3d text-xs"
                                                    />
                                                </div>
                                                <button type="submit" className="btn-3d px-3.5 py-2 text-xs">
                                                    Save Changes
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Light 3D Interactive Widget Preview */}
                <div className="card-3d p-5 flex flex-col justify-between min-h-[340px] bg-gradient-to-b from-white to-slate-50 h-fit">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Interactive Widget Preview</span>
                        <button type="button" onClick={() => setPreviewOpen((o) => !o)} className="text-xs font-bold text-sky-600">
                            {previewOpen ? 'Minimize' : 'Open'}
                        </button>
                    </div>

                    {previewOpen ? (
                        <div className="card-3d overflow-hidden">
                            <div className="px-4 py-3 bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold text-sm flex items-center justify-between">
                                <span>Support Assistant</span>
                                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full">Online</span>
                            </div>
                            <div className="p-3 space-y-2 text-xs bg-white">
                                <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 max-w-[85%]">
                                    Hello! How can I help you today?
                                </div>
                                <div className="p-2.5 rounded-xl bg-sky-500 text-white ml-auto max-w-[85%] shadow-sm">
                                    Do you offer custom AI bots?
                                </div>
                            </div>
                            <div className="px-3 py-2 border-t border-slate-100 text-[11px] text-slate-400 bg-slate-50">Type a message...</div>
                        </div>
                    ) : (
                        <div className="flex-1 flex items-end justify-end">
                            <button type="button" onClick={() => setPreviewOpen(true)} className="btn-3d w-12 h-12 rounded-full">
                                AI
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </AppShell>
    );
}
