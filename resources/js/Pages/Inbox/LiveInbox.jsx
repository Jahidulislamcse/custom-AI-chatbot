import { useEffect, useRef, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

const CHANNEL_BADGE = {
    web: 'bg-indigo-100 text-indigo-700',
    messenger: 'bg-[#e7f3ff] text-[#0084ff]',
    instagram: 'bg-pink-100 text-[#e1306c]',
    whatsapp: 'bg-[#dcfce7] text-[#128C7E]',
};

const CHANNEL_AVATAR = {
    web: 'bg-indigo-600 text-white',
    messenger: 'bg-[#0084ff] text-white',
    instagram: 'bg-gradient-to-tr from-[#833ab4] via-[#fd1d1d] to-[#fcb045] text-white',
    whatsapp: 'bg-[#25D366] text-white',
};

const CHANNEL_THEME = {
    messenger: {
        label: 'Facebook Messenger',
        header: 'bg-gradient-to-r from-[#0084ff] to-[#0066ff] text-white border-b border-blue-600',
        subtext: 'text-blue-100',
        canvas: 'bg-white',
        userBubble: 'bg-[#f0f2f5] text-slate-900 rounded-2xl rounded-bl-sm',
        botBubble: 'bg-[#0084ff] text-white rounded-2xl rounded-br-sm shadow-sm',
        agentBubble: 'bg-indigo-700 text-white rounded-2xl rounded-br-sm shadow-sm',
        formBar: 'bg-white border-t border-slate-200',
        input: 'rounded-full bg-[#f0f2f5] border-0 px-4 py-2.5 text-sm text-slate-900 focus:ring-2 focus:ring-[#0084ff]/30',
        sendBtn: 'rounded-full bg-[#0084ff] hover:bg-[#0073e6] text-white font-bold px-5 py-2.5 text-xs shadow-sm transition',
        tag: 'FB',
    },
    whatsapp: {
        label: 'WhatsApp Business',
        header: 'bg-[#075E54] text-white border-b border-[#054c44]',
        subtext: 'text-emerald-100',
        canvas: 'bg-[#efeae2]',
        userBubble: 'bg-white text-slate-900 rounded-2xl rounded-tl-sm shadow-sm',
        botBubble: 'bg-[#d9fdd3] text-slate-900 rounded-2xl rounded-tr-sm shadow-sm border border-emerald-200/70',
        agentBubble: 'bg-[#d9fdd3] text-slate-900 rounded-2xl rounded-tr-sm shadow-sm border border-amber-300',
        formBar: 'bg-[#f0f2f5] border-t border-slate-200',
        input: 'rounded-full bg-white border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:ring-2 focus:ring-[#00a884]/30',
        sendBtn: 'rounded-full bg-[#00a884] hover:bg-[#008f72] text-white font-bold px-5 py-2.5 text-xs shadow-sm transition',
        tag: 'WA',
    },
    instagram: {
        label: 'Instagram DM',
        header: 'bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#f77737] text-white border-b border-pink-600',
        subtext: 'text-pink-100',
        canvas: 'bg-[#fafafa]',
        userBubble: 'bg-white border border-slate-200 text-slate-900 rounded-3xl shadow-xs',
        botBubble: 'bg-gradient-to-r from-[#833ab4] to-[#e1306c] text-white rounded-3xl shadow-sm',
        agentBubble: 'bg-slate-900 text-white rounded-3xl shadow-sm',
        formBar: 'bg-white border-t border-slate-200',
        input: 'rounded-full bg-slate-100 border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:ring-2 focus:ring-[#e1306c]/30',
        sendBtn: 'rounded-full bg-gradient-to-r from-[#833ab4] to-[#e1306c] text-white font-bold px-5 py-2.5 text-xs shadow-sm hover:brightness-105 transition',
        tag: 'IG',
    },
    web: {
        label: 'Website Widget',
        header: 'bg-slate-900 text-white border-b border-slate-800',
        subtext: 'text-slate-300',
        canvas: 'bg-slate-50',
        userBubble: 'bg-white border border-slate-200 text-slate-800 rounded-2xl shadow-sm',
        botBubble: 'bg-gradient-to-br from-indigo-600 to-blue-700 text-white rounded-2xl shadow-sm',
        agentBubble: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white rounded-2xl shadow-sm',
        formBar: 'bg-white border-t border-slate-200',
        input: 'input-3d flex-1',
        sendBtn: 'btn-3d px-5 py-2.5 text-sm',
        tag: 'WEB',
    },
};

const STATUS_BADGE = {
    bot_active: 'bg-sky-100 text-sky-700',
    human_handover: 'bg-amber-100 text-amber-800',
    closed: 'bg-slate-200 text-slate-600',
};

const CANNED_REPLIES = [
    'Hi! Thanks for reaching out. How can I assist you today?',
    'I am checking this with our team and will update you shortly.',
    'Could you please share your phone number or email so we can follow up?',
    'Thank you for contacting us! Let me know if you need anything else.',
];

export default function LiveInbox({ conversations = [], selectedId = null, cannedReplies = CANNED_REPLIES }) {
    const { auth, flash } = usePage().props;
    const [convList, setConvList] = useState(conversations);
    const [activeId, setActiveId] = useState(selectedId);
    const [channelFilter, setChannelFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [autoSync, setAutoSync] = useState(true);
    const [showInfo, setShowInfo] = useState(true);
    const [replies, setReplies] = useState(cannedReplies.length ? cannedReplies : CANNED_REPLIES);
    const [managingReplies, setManagingReplies] = useState(false);
    const [newReplyText, setNewReplyText] = useState('');
    const [editingReplyIdx, setEditingReplyIdx] = useState(null);
    const [editingReplyText, setEditingReplyText] = useState('');

    const persistReplies = (nextReplies) => {
        setReplies(nextReplies);
        router.post(route('inbox.canned-replies'), { replies: nextReplies }, { preserveScroll: true, preserveState: true });
    };

    const addCannedReply = (e) => {
        e.preventDefault();
        const txt = newReplyText.trim();
        if (!txt) return;
        persistReplies([...replies, txt]);
        setNewReplyText('');
    };

    const saveEditedReply = (idx) => {
        const txt = editingReplyText.trim();
        if (!txt) return;
        const next = replies.map((item, i) => (i === idx ? txt : item));
        persistReplies(next);
        setEditingReplyIdx(null);
        setEditingReplyText('');
    };

    const deleteCannedReply = (idx) => {
        persistReplies(replies.filter((_, i) => i !== idx));
        if (editingReplyIdx === idx) {
            setEditingReplyIdx(null);
        }
    };
    const messagesEndRef = useRef(null);

    useEffect(() => {
        setConvList(conversations);
        if (!activeId && conversations.length > 0) setActiveId(conversations[0].id);
    }, [conversations]);

    // Auto-poll every 5s so new incoming WhatsApp/Messenger/IG messages appear live even without Reverb
    useEffect(() => {
        if (!autoSync) return;
        const timer = setInterval(() => {
            router.reload({ only: ['conversations'], preserveScroll: true, preserveState: true });
        }, 5000);
        return () => clearInterval(timer);
    }, [autoSync]);

    useEffect(() => {
        const businessId = auth?.user?.business_id;
        if (!businessId || !window.Echo) return;

        const ch = window.Echo.private(`business.${businessId}.inbox`);
        ch.listen('.message.received', (msg) => {
            setConvList((prev) =>
                prev.map((c) => {
                    if (c.id !== msg.conversation_id) return c;
                    if ((c.messages || []).some((m) => m.id === msg.id)) return c;
                    return { ...c, messages: [...(c.messages || []), msg], last_message_at: msg.created_at };
                }),
            );
        });

        return () => window.Echo.leave(`business.${businessId}.inbox`);
    }, [auth?.user?.business_id]);

    const filtered = convList.filter((c) => {
        const matchChannel = channelFilter === 'all' || c.channel === channelFilter;
        const matchStatus = statusFilter === 'all' || c.status === statusFilter;
        const q = search.trim().toLowerCase();
        const matchSearch =
            !q ||
            (c.customer_name || '').toLowerCase().includes(q) ||
            (c.external_user_id || '').toLowerCase().includes(q) ||
            (c.messages || []).some((m) => (m.content || '').toLowerCase().includes(q));
        return matchChannel && matchStatus && matchSearch;
    });

    const activeConv = convList.find((c) => c.id === activeId) || filtered[0] || null;
    const theme = CHANNEL_THEME[activeConv?.channel] || CHANNEL_THEME.web;

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [activeConv?.id, activeConv?.messages?.length]);

    const { data, setData, post, processing, reset } = useForm({ message: '' });

    const sendReply = (e) => {
        e.preventDefault();
        if (!activeConv || !data.message.trim()) return;
        post(route('inbox.reply', activeConv.id), {
            preserveScroll: true,
            onSuccess: () => reset('message'),
        });
    };

    const setStatus = (status) => {
        if (!activeConv) return;
        router.post(route('inbox.handover', activeConv.id), { status }, { preserveScroll: true });
    };

    const formatTime = (iso) => {
        if (!iso) return '';
        try {
            return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } catch {
            return '';
        }
    };

    return (
        <AppShell fullWidth title="Live Inbox" subtitle="Channel-themed omnichannel workspace (Messenger, WhatsApp, Instagram & Web)">
            <Head title="Live Inbox" />

            {flash?.error && (
                <div className="mb-3 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                    {flash.error}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-145px)] min-h-[650px]">
                {/* Col 1 (3 cols): Conversations Sidebar */}
                <div className="lg:col-span-4 xl:col-span-3 card-3d flex flex-col overflow-hidden min-h-0">
                    <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider">Conversations</span>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white">{filtered.length}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setAutoSync((v) => !v)}
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                    autoSync ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40' : 'bg-slate-800 text-slate-400 border-slate-700'
                                }`}
                                title="Auto-refresh every 5 seconds"
                            >
                                {autoSync ? '● Live 5s' : 'Paused'}
                            </button>
                            <button
                                type="button"
                                onClick={() => router.reload({ only: ['conversations'], preserveScroll: true })}
                                className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                                title="Refresh now"
                            >
                                ↻
                            </button>
                        </div>
                    </div>

                    <div className="p-3 border-b border-slate-200 bg-slate-50 space-y-2 shrink-0">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name, ID or message..."
                            className="input-3d text-xs py-2"
                        />
                        <div className="flex flex-wrap gap-1">
                            {['all', 'web', 'messenger', 'instagram', 'whatsapp'].map((ch) => (
                                <button
                                    key={ch}
                                    type="button"
                                    onClick={() => setChannelFilter(ch)}
                                    className={`px-2 py-1 text-[10px] uppercase rounded-lg font-bold transition ${
                                        channelFilter === ch
                                            ? 'bg-slate-900 text-white shadow-xs'
                                            : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'
                                    }`}
                                >
                                    {ch}
                                </button>
                            ))}
                        </div>
                        <div className="flex gap-1">
                            {[
                                { id: 'all', label: 'All Status' },
                                { id: 'bot_active', label: 'AI Bot' },
                                { id: 'human_handover', label: 'Handover' },
                                { id: 'closed', label: 'Closed' },
                            ].map((st) => (
                                <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => setStatusFilter(st.id)}
                                    className={`flex-1 py-1 text-[10px] rounded-md font-bold transition ${
                                        statusFilter === st.id
                                            ? 'bg-indigo-600 text-white'
                                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    {st.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-2.5 space-y-2 bg-slate-50/40">
                        {filtered.length === 0 ? (
                            <p className="text-sm text-slate-500 text-center py-10">No matching conversations.</p>
                        ) : (
                            filtered.map((c) => {
                                const lastMsg = c.messages?.[c.messages.length - 1];
                                const isSel = activeConv?.id === c.id;
                                const displayName = c.customer_name || c.external_user_id || 'Visitor';
                                const avatarChar = displayName.replace('@', '').charAt(0).toUpperCase() || 'V';
                                return (
                                    <button
                                        key={c.id}
                                        type="button"
                                        onClick={() => setActiveId(c.id)}
                                        className={`w-full text-left p-3 rounded-xl border transition flex items-start gap-2.5 ${
                                            isSel
                                                ? 'bg-indigo-50/90 border-indigo-500 shadow-sm ring-1 ring-indigo-500/20'
                                                : 'bg-white border-slate-200 hover:border-slate-300'
                                        }`}
                                    >
                                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${CHANNEL_AVATAR[c.channel] || CHANNEL_AVATAR.web}`}>
                                            {avatarChar}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-1.5 mb-0.5">
                                                <span className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                                                    {displayName}
                                                </span>
                                                <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full shrink-0 ${CHANNEL_BADGE[c.channel] || ''}`}>
                                                    {c.channel}
                                                </span>
                                            </div>
                                            <div className="text-xs text-slate-600 truncate">{lastMsg?.content || 'No messages'}</div>
                                            <div className="mt-1.5 flex items-center justify-between gap-1">
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_BADGE[c.status] || ''}`}>
                                                    {c.status}
                                                </span>
                                                <span className="text-[10px] text-slate-400 font-medium">
                                                    {formatTime(c.last_message_at || lastMsg?.created_at)}
                                                </span>
                                            </div>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Col 2 (6 cols): Channel-Themed Chat Window */}
                <div className={`${showInfo ? 'lg:col-span-8 xl:col-span-6' : 'lg:col-span-8 xl:col-span-9'} card-3d flex flex-col overflow-hidden min-h-0`}>
                    {!activeConv ? (
                        <div className="flex-1 flex items-center justify-center p-8 text-slate-500 text-sm">
                            Select a conversation to view messages or take over from the AI.
                        </div>
                    ) : (
                        <>
                            <div className={`px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0 ${theme.header}`}>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-white/20 border border-white/30 flex items-center justify-center text-xs font-black">
                                        {theme.tag}
                                    </div>
                                    <div>
                                        <div className="font-extrabold text-white text-base leading-tight">
                                            {activeConv.customer_name || activeConv.external_user_id}
                                        </div>
                                        <div className={`text-xs ${theme.subtext}`}>
                                            <strong>{theme.label}</strong> • Status: <strong>{activeConv.status}</strong>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    {activeConv.status !== 'human_handover' && (
                                        <button type="button" onClick={() => setStatus('human_handover')} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-slate-900 shadow-sm hover:bg-slate-100">
                                            Take Over (Pause AI)
                                        </button>
                                    )}
                                    {activeConv.status !== 'bot_active' && (
                                        <button type="button" onClick={() => setStatus('bot_active')} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/20 text-white border border-white/30 hover:bg-white/30">
                                            Resume Bot
                                        </button>
                                    )}
                                    {activeConv.status !== 'closed' && (
                                        <button type="button" onClick={() => setStatus('closed')} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-black/25 text-white hover:bg-black/35">
                                            Close
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setShowInfo((v) => !v)}
                                        className="hidden xl:inline-flex px-2.5 py-1.5 rounded-xl text-xs font-bold bg-white/15 text-white hover:bg-white/25"
                                    >
                                        {showInfo ? 'Hide Info' : 'Show Info'}
                                    </button>
                                </div>
                            </div>

                            <div className={`flex-1 p-5 overflow-y-auto space-y-3 ${theme.canvas}`}>
                                {(activeConv.messages || []).map((m) => {
                                    const isUser = m.sender_type === 'user';
                                    const bubbleClass = isUser
                                        ? theme.userBubble
                                        : m.sender_type === 'agent'
                                        ? theme.agentBubble
                                        : theme.botBubble;

                                    return (
                                        <div key={m.id} className={`flex flex-col ${isUser ? 'items-start' : 'items-end'}`}>
                                            <span className="text-[10px] font-bold uppercase text-slate-500 mb-0.5 px-1">
                                                {isUser ? (activeConv.customer_name || 'Customer') : m.sender_type === 'agent' ? 'Human Agent' : 'AI Bot'}
                                                {m.created_at ? ` • ${formatTime(m.created_at)}` : ''}
                                            </span>
                                            <div className={`max-w-[78%] px-4 py-2.5 text-sm whitespace-pre-wrap ${bubbleClass}`}>
                                                <span>{m.content}</span>
                                                {!isUser && activeConv.channel === 'whatsapp' && (
                                                    <span className="ml-2 text-[10px] font-bold text-sky-600">✓✓</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={messagesEndRef} />
                            </div>

                            <form onSubmit={sendReply} className={`p-3.5 flex items-center gap-3 shrink-0 ${theme.formBar}`}>
                                <input
                                    type="text"
                                    value={data.message}
                                    onChange={(e) => setData('message', e.target.value)}
                                    placeholder={`Reply on ${theme.label} (auto-switches to human_handover)...`}
                                    className={`flex-1 outline-none ${theme.input}`}
                                />
                                <button type="submit" disabled={processing} className={theme.sendBtn}>
                                    {processing ? 'Sending...' : 'Send Reply'}
                                </button>
                            </form>
                        </>
                    )}
                </div>

                {/* Col 3 (3 cols): Customer Details, Lead CRM & Canned Replies */}
                {showInfo && (
                    <div className="hidden xl:flex xl:col-span-3 card-3d flex-col overflow-hidden min-h-0">
                        <div className="px-4 py-3 bg-slate-900 text-white text-xs font-extrabold uppercase tracking-wider shrink-0">
                            Customer &amp; Quick Tools
                        </div>

                        {!activeConv ? (
                            <div className="p-5 text-xs text-slate-500">Select a conversation to inspect customer &amp; lead details.</div>
                        ) : (
                            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                {/* Customer Profile */}
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black shrink-0 ${CHANNEL_AVATAR[activeConv.channel] || CHANNEL_AVATAR.web}`}>
                                            {(activeConv.customer_name || activeConv.external_user_id || 'V').charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm font-extrabold text-slate-900 truncate">
                                                {activeConv.customer_name || 'Unknown Visitor'}
                                            </div>
                                            <div className="text-[11px] text-slate-500 truncate">ID: {activeConv.external_user_id}</div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-xs">
                                        <div>
                                            <span className="text-slate-500 block text-[10px] uppercase font-bold">Channel</span>
                                            <strong className="uppercase text-slate-800">{activeConv.channel}</strong>
                                        </div>
                                        <div>
                                            <span className="text-slate-500 block text-[10px] uppercase font-bold">Messages</span>
                                            <strong className="text-slate-800">{(activeConv.messages || []).length}</strong>
                                        </div>
                                    </div>
                                </div>

                                {/* Captured Lead Info */}
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-extrabold text-slate-900">Lead CRM Record</span>
                                        <Link href={route('leads.index')} className="text-[11px] font-bold text-indigo-600 hover:underline">
                                            Open CRM →
                                        </Link>
                                    </div>
                                    {activeConv.lead ? (
                                        <div className="text-xs space-y-1 text-slate-700">
                                            <div><strong>Name:</strong> {activeConv.lead.name || '—'}</div>
                                            <div><strong>Phone:</strong> {activeConv.lead.phone || '—'}</div>
                                            <div><strong>Email:</strong> {activeConv.lead.email || '—'}</div>
                                            <div><strong>Status:</strong> <span className="uppercase font-bold text-indigo-700">{activeConv.lead.status}</span></div>
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-500">
                                            No lead captured yet. AI automatically extracts Name, Phone &amp; Email when shared.
                                        </p>
                                    )}
                                </div>

                                {/* Quick Canned Replies */}
                                <div className="space-y-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="text-xs font-extrabold text-slate-900">Quick Canned Replies (1-Click)</div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setManagingReplies((m) => !m);
                                                setEditingReplyIdx(null);
                                            }}
                                            className="text-[11px] font-bold text-sky-700 hover:underline"
                                        >
                                            {managingReplies ? 'Done' : 'Manage'}
                                        </button>
                                    </div>
                                    <div className="space-y-1.5">
                                        {replies.map((txt, i) => (
                                            <div key={i} className="space-y-1.5">
                                                {editingReplyIdx === i ? (
                                                    <div className="p-2 rounded-xl bg-sky-50 border border-sky-200 space-y-1.5">
                                                        <textarea
                                                            rows={2}
                                                            value={editingReplyText}
                                                            onChange={(e) => setEditingReplyText(e.target.value)}
                                                            className="input-3d text-xs"
                                                        />
                                                        <div className="flex justify-end gap-1.5">
                                                            <button type="button" onClick={() => setEditingReplyIdx(null)} className="px-2 py-1 text-[11px] font-bold text-slate-600">
                                                                Cancel
                                                            </button>
                                                            <button type="button" onClick={() => saveEditedReply(i)} className="btn-3d px-2.5 py-1 text-[11px]">
                                                                Save
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-start gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setData('message', txt)}
                                                            className="flex-1 text-left p-2.5 rounded-xl bg-white border border-sky-200/80 hover:border-sky-400 hover:bg-sky-50/50 text-xs text-slate-700 transition"
                                                        >
                                                            {txt}
                                                        </button>
                                                        {managingReplies && (
                                                            <div className="flex flex-col gap-1 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setEditingReplyIdx(i);
                                                                        setEditingReplyText(txt);
                                                                    }}
                                                                    className="px-2 py-1 rounded-lg bg-sky-50 border border-sky-200 text-[10px] font-bold text-sky-700 hover:bg-sky-100"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => deleteCannedReply(i)}
                                                                    className="px-2 py-1 rounded-lg bg-rose-50 border border-rose-200 text-[10px] font-bold text-rose-600 hover:bg-rose-100"
                                                                >
                                                                    Del
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    {managingReplies && (
                                        <form onSubmit={addCannedReply} className="pt-2 border-t border-sky-100 space-y-1.5">
                                            <textarea
                                                rows={2}
                                                value={newReplyText}
                                                onChange={(e) => setNewReplyText(e.target.value)}
                                                placeholder="Add a new quick reply..."
                                                className="input-3d text-xs"
                                            />
                                            <button type="submit" className="btn-3d w-full py-1.5 text-xs">
                                                + Add Quick Reply
                                            </button>
                                        </form>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </AppShell>
    );
}
