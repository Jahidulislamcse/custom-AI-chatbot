import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

const STATUS_BADGE = {
    indexed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-100 text-amber-700 border-amber-200',
    failed: 'bg-rose-100 text-rose-700 border-rose-200',
};

export default function KbManager({ sources = [], brands = [], selectedBrandId = null, connections = [], canAdd = true }) {
    const [sourceType, setSourceType] = useState('faq');
    const [testQuestion, setTestQuestion] = useState('');
    const [testBrandId, setTestBrandId] = useState(selectedBrandId ? String(selectedBrandId) : '');
    const [testChannelId, setTestChannelId] = useState('');
    const [testResult, setTestResult] = useState(null);
    const [testing, setTesting] = useState(false);

    const { data, setData, post, processing, reset, errors } = useForm({
        type: 'faq',
        title: '',
        faqs: [{ question: '', answer: '' }],
        content: '',
        file: null,
        tenant_brand_id: selectedBrandId ? String(selectedBrandId) : '',
        target_connection_ids: [],
    });

    const toggleConnectionTarget = (id) => {
        const exists = data.target_connection_ids.includes(id);
        setData(
            'target_connection_ids',
            exists ? data.target_connection_ids.filter((x) => x !== id) : [...data.target_connection_ids, id],
        );
    };

    const connectionLabel = (c) => `[${c.channel.toUpperCase()}] ${c.account_name || c.external_account_id}`;

    const switchType = (t) => {
        setSourceType(t);
        setData('type', t);
    };

    const addFaqRow = () => {
        setData('faqs', [...data.faqs, { question: '', answer: '' }]);
    };

    const removeFaqRow = (idx) => {
        if (data.faqs.length <= 1) return;
        setData('faqs', data.faqs.filter((_, i) => i !== idx));
    };

    const updateFaqRow = (idx, field, val) => {
        setData('faqs', data.faqs.map((item, i) => (i === idx ? { ...item, [field]: val } : item)));
    };

    const submitSource = (e) => {
        e.preventDefault();
        post(route('kb.store'), {
            forceFormData: true,
            onSuccess: () => {
                reset('title', 'content', 'file');
                setData('faqs', [{ question: '', answer: '' }]);
            },
        });
    };

    const runPlayground = async (e) => {
        e.preventDefault();
        if (!testQuestion.trim()) return;
        setTesting(true);
        try {
            const res = await window.axios.post(route('kb.playground'), {
                question: testQuestion,
                tenant_brand_id: testBrandId ? Number(testBrandId) : null,
                channel_connection_id: testChannelId ? Number(testChannelId) : null,
            });
            setTestResult(res.data);
        } finally {
            setTesting(false);
        }
    };

    return (
        <AppShell title="Knowledge Base & FAQ Training" subtitle="Upload PDFs, add Q&A pairs, and test semantic RAG retrieval">
            <Head title="Knowledge Base" />

            <div className="grid lg:grid-cols-3 gap-6">
                {/* Left 2 Cols: Add Source + Sources List */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="card-3d p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                            <h2 className="text-base font-extrabold text-slate-900">Add Training Source</h2>
                            <div className="flex gap-2">
                                {[
                                    { id: 'faq', label: 'FAQ Q&A' },
                                    { id: 'text', label: 'Plain Text' },
                                    { id: 'pdf', label: 'PDF / DOC / DOCX' },
                                ].map((t) => (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => switchType(t.id)}
                                        className={`px-3 py-1.5 text-xs ${sourceType === t.id ? 'btn-3d' : 'btn-3d-secondary'}`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {!canAdd && (
                            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                                Knowledge Base source limit reached for your current SaaS plan. Upgrade your plan to add more.
                            </div>
                        )}

                        <form onSubmit={submitSource} className="space-y-4">
                            {brands.length > 0 && (
                                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 space-y-1.5">
                                    <label className="block text-xs font-extrabold text-slate-800">
                                        1. Select Business (trains all WhatsApp, Instagram &amp; Pages under this Business at once)
                                    </label>
                                    <select
                                        value={data.tenant_brand_id}
                                        onChange={(e) => setData('tenant_brand_id', e.target.value)}
                                        className="input-3d text-xs font-bold"
                                    >
                                        <option value="">All Businesses (Shared Knowledge)</option>
                                        {brands.map((b) => (
                                            <option key={b.id} value={b.id}>{b.name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">Source Title</label>
                                <input
                                    type="text"
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    placeholder="e.g., Delivery & Return Policy"
                                    className="input-3d"
                                    required
                                />
                            </div>

                            {sourceType === 'faq' && (
                                <div className="space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
                                        <span>Tip: Train in English, বাংলা, or <strong>Banglish</strong> (e.g. <em>&ldquo;delivery charge koto?&rdquo;</em>). Banglish/Bangla questions auto-reply in <strong>বাংলা</strong>; English replies in <strong>English</strong>.</span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setData((prev) => ({
                                                    ...prev,
                                                    title: prev.title || 'Delivery Charge (Banglish + Bangla)',
                                                    faqs: [
                                                        {
                                                            question: 'Delivery charge koto? / ডেলিভারি চার্জ কত? / What is the delivery fee?',
                                                            answer: 'ঢাকার ভেতরে ডেলিভারি চার্জ ৬০ টাকা (২৪–৪৮ ঘণ্টা) এবং ঢাকার বাইরে ১২০ টাকা। Inside Dhaka delivery is 60 BDT and outside Dhaka is 120 BDT.',
                                                        },
                                                        ...prev.faqs.slice(1),
                                                    ],
                                                }));
                                            }}
                                            className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-bold hover:bg-sky-700 shrink-0"
                                        >
                                            Fill Banglish Sample
                                        </button>
                                    </div>

                                    {data.faqs.map((faq, idx) => (
                                        <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-extrabold text-slate-700">FAQ #{idx + 1}</span>
                                                {data.faqs.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeFaqRow(idx)}
                                                        className="text-xs font-bold text-rose-600 hover:underline"
                                                    >
                                                        Remove
                                                    </button>
                                                )}
                                            </div>
                                            <div className="grid sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-700 mb-1">Question (English / বাংলা / Banglish)</label>
                                                    <textarea
                                                        rows={2}
                                                        value={faq.question}
                                                        onChange={(e) => updateFaqRow(idx, 'question', e.target.value)}
                                                        placeholder="e.g., Delivery charge koto? / ডেলিভারি চার্জ কত?"
                                                        className="input-3d text-xs"
                                                        required
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-700 mb-1">Answer</label>
                                                    <textarea
                                                        rows={2}
                                                        value={faq.answer}
                                                        onChange={(e) => updateFaqRow(idx, 'answer', e.target.value)}
                                                        placeholder="e.g., ঢাকার ভেতরে ডেলিভারি চার্জ ৬০ টাকা..."
                                                        className="input-3d text-xs"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}

                                    <button
                                        type="button"
                                        onClick={addFaqRow}
                                        className="btn-3d-secondary px-3.5 py-1.5 text-xs"
                                    >
                                        + Add Another FAQ
                                    </button>
                                </div>
                            )}

                            {sourceType === 'text' && (
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Business Text Content</label>
                                    <textarea rows={4} value={data.content} onChange={(e) => setData('content', e.target.value)} className="input-3d" required />
                                </div>
                            )}

                            {sourceType === 'pdf' && (
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Upload Document (PDF, DOC, DOCX — Max 10MB)</label>
                                    <input
                                        type="file"
                                        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                        onChange={(e) => setData('file', e.target.files[0])}
                                        className="input-3d"
                                        required
                                    />
                                </div>
                            )}

                            {connections.length > 0 && (
                                <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-200 space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-xs font-extrabold text-slate-800">
                                            Assign to Business / Channels (leave empty for All Channels)
                                        </span>
                                        {data.target_connection_ids.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setData('target_connection_ids', [])}
                                                className="text-[11px] font-bold text-sky-700 hover:underline"
                                            >
                                                Reset to All Channels
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {connections.map((c) => {
                                            const selected = data.target_connection_ids.includes(c.id);
                                            return (
                                                <button
                                                    key={c.id}
                                                    type="button"
                                                    onClick={() => toggleConnectionTarget(c.id)}
                                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                                                        selected
                                                            ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
                                                            : 'bg-white text-slate-700 border-sky-200 hover:border-sky-400'
                                                    }`}
                                                >
                                                    {selected ? '✓ ' : ''}{connectionLabel(c)}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {Object.keys(errors).length > 0 && <div className="text-xs font-bold text-rose-600">{Object.values(errors).join(' ')}</div>}

                            <button type="submit" disabled={processing || !canAdd} className="btn-3d px-5 py-2.5 text-sm disabled:opacity-50">
                                {processing ? 'Uploading & Indexing...' : 'Save & Index Source'}
                            </button>
                        </form>
                    </div>

                    {/* Indexed Sources List */}
                    <div className="card-3d p-6">
                        <h2 className="text-base font-extrabold text-slate-900 mb-4">Trained Sources ({sources.length})</h2>
                        {sources.length === 0 ? (
                            <p className="text-sm text-slate-500">No knowledge sources yet. Add an FAQ or PDF above to train your bot.</p>
                        ) : (
                            <div className="space-y-3">
                                {sources.map((s) => (
                                    <div key={s.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-extrabold text-slate-900">{s.title}</span>
                                                <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">{s.type}</span>
                                                <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full border ${STATUS_BADGE[s.status] || ''}`}>
                                                    {s.status}
                                                </span>
                                            </div>
                                            <div className="text-xs text-slate-500 mt-1">
                                                {s.chunks_count ?? 0} indexed chunks •{' '}
                                                <span className="font-bold text-sky-700">
                                                    {s.brand?.name
                                                        ? `Business: ${s.brand.name}`
                                                        : (!s.target_connection_ids || s.target_connection_ids.length === 0
                                                            ? 'All Businesses / Channels'
                                                            : s.target_connection_ids
                                                                  .map((cid) => {
                                                                      const found = connections.find((c) => c.id === cid);
                                                                      return found ? connectionLabel(found) : `#${cid}`;
                                                                  })
                                                                  .join(', '))}
                                                </span>
                                            </div>
                                            {s.error_message && <div className="text-xs text-rose-600 mt-1">{s.error_message}</div>}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => router.post(route('kb.reindex', s.id))}
                                                className="btn-3d-secondary px-3 py-1.5 text-xs"
                                            >
                                                Re-index
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => router.delete(route('kb.destroy', s.id))}
                                                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Col: Test Chatbot Playground */}
                <div className="card-3d p-6 flex flex-col justify-between bg-gradient-to-b from-white to-sky-50/60 h-fit">
                    <div>
                        <h2 className="text-base font-extrabold text-slate-900 mb-1">Test Chatbot Playground</h2>
                        <p className="text-xs text-slate-500 mb-4">Verify which KB chunks are retrieved and how your bot replies.</p>

                        <form onSubmit={runPlayground} className="space-y-3 mb-4">
                            {brands.length > 0 && (
                                <select
                                    value={testBrandId}
                                    onChange={(e) => setTestBrandId(e.target.value)}
                                    className="input-3d text-xs font-bold"
                                >
                                    <option value="">All Businesses</option>
                                    {brands.map((b) => (
                                        <option key={b.id} value={b.id}>Business: {b.name}</option>
                                    ))}
                                </select>
                            )}
                            {connections.length > 0 && (
                                <select
                                    value={testChannelId}
                                    onChange={(e) => setTestChannelId(e.target.value)}
                                    className="input-3d text-xs"
                                >
                                    <option value="">All Channels (Combined)</option>
                                    {connections.map((c) => (
                                        <option key={c.id} value={c.id}>{connectionLabel(c)}</option>
                                    ))}
                                </select>
                            )}
                            <input
                                type="text"
                                value={testQuestion}
                                onChange={(e) => setTestQuestion(e.target.value)}
                                placeholder="Ask in English, বাংলা, or Banglish (e.g. delivery charge koto?)..."
                                className="input-3d"
                            />
                            <button type="submit" disabled={testing} className="btn-3d w-full py-2.5 text-sm">
                                {testing ? 'Searching & Replying...' : 'Test RAG Reply'}
                            </button>
                        </form>

                        {testResult && (
                            <div className="space-y-3">
                                <div className="p-3.5 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white text-sm shadow">
                                    <div className="text-[10px] uppercase font-bold opacity-80 mb-1">Bot Reply ({testResult.model})</div>
                                    {testResult.reply}
                                </div>
                                <div className="text-xs font-bold text-slate-600 uppercase tracking-wider">Retrieved Context ({testResult.chunks?.length || 0})</div>
                                {(testResult.chunks || []).map((c, idx) => (
                                    <div key={idx} className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-700">
                                        <div className="font-bold text-sky-600 mb-0.5">Score: {Number(c.score).toFixed(3)}</div>
                                        <div className="line-clamp-3">{c.chunk_text}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppShell>
    );
}
