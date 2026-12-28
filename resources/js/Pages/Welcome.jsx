import { useEffect, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';

const CHANNEL_DEMOS = {
    web: {
        label: 'Website Widget',
        badge: 'bot_active',
        userMsg: 'Hi! Do you build custom Laravel e-commerce & AI chatbots?',
        botMsg: 'Yes! We deliver custom Laravel + AI platforms with 24/7 support. May I have your Name and Phone/Email for a free quote?',
        leadMsg: 'Rahim Uddin • 017XXXXXXXX • rahim@example.com',
        note: '✓ Lead saved to CRM & Reverb alert sent to team',
    },
    messenger: {
        label: 'FB Messenger',
        badge: 'bot_active',
        userMsg: 'What are your delivery charges inside Dhaka?',
        botMsg: 'From our Knowledge Base: Inside Dhaka delivery is ৳60 (24–48 hrs) and outside Dhaka is ৳120.',
        leadMsg: 'Want to place an order? Share your phone number!',
        note: '✓ Answered in 0.8s from PDF Knowledge Base (RAG)',
    },
    instagram: {
        label: 'Instagram DM',
        badge: 'human_handover',
        userMsg: 'Can I speak with a human agent about a bulk order?',
        botMsg: 'Of course! I am handing this chat over to a human specialist right now.',
        leadMsg: 'Agent Tareq joined the chat via Live Inbox',
        note: '⚡ Urgent Handover alert pushed to Notification Bar',
    },
};

export default function Welcome({ auth, plans = [], sliders = [], demoWidgetKey = null }) {
    const { platform_brand } = usePage().props;
    const [activeChannel, setActiveChannel] = useState('web');
    const [yearly, setYearly] = useState(false);
    const [slideIdx, setSlideIdx] = useState(0);
    const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
    const [contactBusy, setContactBusy] = useState(false);
    const [contactStatus, setContactStatus] = useState(null);

    useEffect(() => {
        if (!demoWidgetKey) return;
        const script = document.createElement('script');
        script.src = `${window.location.origin}/widget.js?v=3`;
        script.setAttribute('data-key', demoWidgetKey);
        script.async = true;
        document.body.appendChild(script);

        return () => {
            script.remove();
            document.getElementById('chatbot-saas-widget-root')?.remove();
        };
    }, [demoWidgetKey]);

    const submitContact = async (e) => {
        e.preventDefault();
        if (!demoWidgetKey || contactBusy) return;
        setContactBusy(true);
        setContactStatus(null);
        try {
            const res = await fetch(`${window.location.origin}/api/widget/${demoWidgetKey}/contact`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify(contactForm),
            });
            const payload = await res.json();
            if (res.ok && payload.ok) {
                setContactStatus({ ok: true, text: payload.message || 'Thank you! Your message has been received.' });
                setContactForm({ name: '', email: '', phone: '', subject: '', message: '' });
            } else {
                setContactStatus({ ok: false, text: payload?.message || 'Could not send message. Please try again.' });
            }
        } catch {
            setContactStatus({ ok: false, text: 'Network error. Please try again.' });
        } finally {
            setContactBusy(false);
        }
    };

    const activeSliders = sliders.length > 0 ? sliders : [
        {
            title: 'Automate Support & Capture Leads 24/7 Across Every Channel',
            subtitle: 'Train a custom AI assistant on your business FAQs and PDFs, connect Website, Facebook Messenger & Instagram, and hand over to human agents anytime.',
            cta_text: 'Launch Your Chatbot',
            cta_url: '/register',
            image_url: '',
        },
    ];

    useEffect(() => {
        if (activeSliders.length <= 1) return;
        const t = setInterval(() => setSlideIdx((i) => (i + 1) % activeSliders.length), 6000);
        return () => clearInterval(t);
    }, [activeSliders.length]);

    const currentSlide = activeSliders[slideIdx % activeSliders.length] || activeSliders[0];

    const demo = CHANNEL_DEMOS[activeChannel];

    const features = [
        { title: '24/7 AI Replies', desc: 'Instant, accurate customer support powered by Gemini or OpenAI grounded in your business knowledge.' },
        { title: 'Website, Messenger & IG', desc: 'Connect your website widget, Facebook Page Messenger, and Instagram DM into one unified inbox.' },
        { title: 'Knowledge Base & FAQ RAG', desc: 'Train your bot in seconds using FAQ pairs, text, or PDF documents with semantic retrieval.' },
        { title: 'Automated Lead Capture', desc: 'Naturally collects Name, Phone, Email & Inquiry into your Lead CRM with 1-click CSV export.' },
        { title: 'Human Agent Handover', desc: 'Take over any live chat in real time, reply manually from the dashboard, or hand back to AI.' },
        { title: 'Usage & SaaS Controls', desc: 'Track conversation history, token costs, dynamic settings, and team permissions effortlessly.' },
    ];

    return (
        <>
            <Head title="Custom AI Chatbot SaaS Platform" />
            <div className="min-h-screen bg-gradient-to-b from-sky-100/60 via-slate-100 to-indigo-50/70 text-slate-900 relative overflow-x-hidden">
                <div className="absolute -top-24 left-1/4 w-[480px] h-[360px] bg-sky-200/35 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute top-10 right-1/4 w-[420px] h-[360px] bg-indigo-200/35 rounded-full blur-3xl pointer-events-none" />

                <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-40">
                    <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            {platform_brand?.logo_path ? (
                                <img src={platform_brand.logo_path} alt="Logo" className="w-10 h-10 rounded-xl object-cover shadow-sm border border-slate-200 bg-white" />
                            ) : (
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 flex items-center justify-center text-white font-black shadow-[0_6px_14px_-3px_rgba(67,56,202,0.45)]">
                                    AI
                                </div>
                            )}
                            <span className="font-extrabold text-lg tracking-tight text-slate-900">
                                {platform_brand?.name || 'ChatBot SaaS'}
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            {auth?.user ? (
                                <Link href={route('dashboard')} className="btn-3d px-4 py-2 text-sm">
                                    Go to Dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link href={route('login')} className="btn-3d-secondary px-4 py-2 text-sm">
                                        Log in
                                    </Link>
                                    <Link href={route('register')} className="btn-3d px-4 py-2 text-sm">
                                        Start Free
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <section className="max-w-7xl mx-auto px-6 pt-16 pb-20 grid lg:grid-cols-2 gap-12 items-center relative z-10">
                    <div>
                        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white text-indigo-700 border border-indigo-200 shadow-sm mb-5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            Omnichannel AI Support &amp; Lead CRM
                        </span>
                        <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 leading-tight mb-5">
                            {currentSlide.title}
                        </h1>
                        <p className="text-slate-700 text-lg font-medium mb-8">
                            {currentSlide.subtitle}
                        </p>
                        <div className="flex flex-wrap gap-4">
                            <Link href={auth?.user ? route('dashboard') : (currentSlide.cta_url || route('register'))} className="btn-3d px-6 py-3.5 text-sm">
                                {currentSlide.cta_text || 'Launch Your Chatbot'}
                            </Link>
                            <a href="#pricing" className="btn-3d-secondary px-6 py-3.5 text-sm">
                                View SaaS Plans
                            </a>
                        </div>
                        {activeSliders.length > 1 && (
                            <div className="flex items-center gap-2 mt-6">
                                {activeSliders.map((_, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        onClick={() => setSlideIdx(i)}
                                        className={`h-2 rounded-full transition-all ${i === slideIdx % activeSliders.length ? 'w-8 bg-indigo-600' : 'w-2.5 bg-slate-300'}`}
                                        aria-label={`Slide ${i + 1}`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Light 3D Interactive Channel Switcher Preview */}
                    <div className="card-3d p-6 relative">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100">
                            <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                                {Object.entries(CHANNEL_DEMOS).map(([key, item]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => setActiveChannel(key)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                            activeChannel === key
                                                ? 'bg-white text-sky-700 shadow-sm border border-slate-200'
                                                : 'text-slate-500 hover:text-slate-800'
                                        }`}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                            <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                                demo.badge === 'human_handover' ? 'bg-amber-100 text-amber-700' : 'bg-sky-100 text-sky-700'
                            }`}>
                                {demo.badge}
                            </span>
                        </div>

                        <div className="space-y-3 text-sm">
                            <div className="p-3.5 rounded-2xl bg-slate-100 text-slate-800 max-w-[85%] shadow-sm">{demo.userMsg}</div>
                            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white ml-auto max-w-[85%] shadow-md shadow-sky-500/20">
                                {demo.botMsg}
                            </div>
                            <div className="p-3.5 rounded-2xl bg-slate-100 text-slate-800 max-w-[85%] shadow-sm">{demo.leadMsg}</div>
                            <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                                {demo.note}
                            </div>
                        </div>
                    </div>
                </section>

                <section className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200/80">
                    <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-10 text-center">Everything Built Into One SaaS Platform</h2>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {features.map((f, idx) => {
                            const tints = [
                                'from-white to-sky-50/90 border-sky-200',
                                'from-white to-indigo-50/90 border-indigo-200',
                                'from-white to-emerald-50/90 border-emerald-200',
                                'from-white to-amber-50/90 border-amber-200',
                                'from-white to-purple-50/90 border-purple-200',
                                'from-white to-cyan-50/90 border-cyan-200',
                            ];
                            return (
                                <div key={f.title} className={`card-3d-hover p-6 bg-gradient-to-br ${tints[idx % tints.length]}`}>
                                    <h3 className="text-lg font-extrabold text-slate-900 mb-2">{f.title}</h3>
                                    <p className="text-[15px] text-slate-700">{f.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section id="pricing" className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200/80">
                    <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-3 text-center">Simple SaaS Plans</h2>
                    <div className="flex items-center justify-center gap-3 mb-10">
                        <span className={`text-xs font-bold ${!yearly ? 'text-slate-900' : 'text-slate-400'}`}>Monthly</span>
                        <button
                            type="button"
                            onClick={() => setYearly((y) => !y)}
                            className="w-12 h-6 rounded-full bg-slate-200 border border-slate-300 p-0.5 flex items-center shadow-inner transition"
                            aria-label="Toggle yearly billing"
                        >
                            <span className={`w-5 h-5 rounded-full bg-gradient-to-b from-sky-400 to-indigo-600 shadow transition-transform ${yearly ? 'translate-x-6' : ''}`} />
                        </button>
                        <span className={`text-xs font-bold ${yearly ? 'text-emerald-600' : 'text-slate-400'}`}>Yearly (Save 20%)</span>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                        {plans.map((plan, idx) => {
                            const price = yearly ? Math.round(plan.price_bdt * 0.8) : plan.price_bdt;
                            const isPopular = idx === 1;
                            return (
                                <div
                                    key={plan.id}
                                    className={`card-3d-hover p-6 flex flex-col justify-between ${
                                        isPopular ? 'ring-2 ring-sky-400 bg-gradient-to-b from-white to-sky-50/50' : ''
                                    }`}
                                >
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-sm font-extrabold text-sky-600 uppercase tracking-wider">{plan.name}</span>
                                            {isPopular && <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-sky-500 text-white shadow-sm">POPULAR</span>}
                                        </div>
                                        <div className="text-3xl font-black text-slate-900 mb-4">
                                            ৳{Number(price).toLocaleString()}
                                            <span className="text-sm font-normal text-slate-500"> / month</span>
                                        </div>
                                        <ul className="space-y-2 text-sm text-slate-600 mb-6">
                                            <li>• {plan.monthly_message_limit.toLocaleString()} AI replies / month</li>
                                            <li>• Up to {plan.max_kb_sources} Knowledge Base sources</li>
                                            <li>• Up to {plan.max_agents} Support Agents</li>
                                            <li>• Website + Messenger + Instagram</li>
                                        </ul>
                                    </div>
                                    <Link href={route('register')} className={`${isPopular ? 'btn-3d' : 'btn-3d-secondary'} w-full py-2.5 text-sm`}>
                                        Get Started
                                    </Link>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {demoWidgetKey && (
                    <section id="contact" className="max-w-3xl mx-auto px-6 pb-20 pt-4">
                        <div className="card-3d p-6 sm:p-8">
                            <h2 className="text-2xl font-black text-slate-900 mb-1">Contact Us</h2>
                            <p className="text-xs text-slate-600 mb-5">
                                Send a message directly to our Live Inbox &amp; Lead CRM.
                            </p>
                            {contactStatus && (
                                <div className={`mb-4 px-4 py-3 rounded-xl text-xs font-bold border ${contactStatus.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
                                    {contactStatus.text}
                                </div>
                            )}
                            <form onSubmit={submitContact} className="space-y-3.5">
                                <div className="grid sm:grid-cols-2 gap-3.5">
                                    <input
                                        type="text"
                                        required
                                        value={contactForm.name}
                                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                                        placeholder="Your Name *"
                                        className="input-3d"
                                    />
                                    <input
                                        type="email"
                                        value={contactForm.email}
                                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                                        placeholder="Email Address"
                                        className="input-3d"
                                    />
                                </div>
                                <div className="grid sm:grid-cols-2 gap-3.5">
                                    <input
                                        type="text"
                                        value={contactForm.phone}
                                        onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                                        placeholder="Phone Number"
                                        className="input-3d"
                                    />
                                    <input
                                        type="text"
                                        value={contactForm.subject}
                                        onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                                        placeholder="Subject"
                                        className="input-3d"
                                    />
                                </div>
                                <textarea
                                    rows={3}
                                    required
                                    value={contactForm.message}
                                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                                    placeholder="How can we help you? *"
                                    className="input-3d"
                                />
                                <button type="submit" disabled={contactBusy} className="btn-3d px-6 py-2.5 text-sm disabled:opacity-50">
                                    {contactBusy ? 'Sending...' : 'Send Message'}
                                </button>
                            </form>
                        </div>
                    </section>
                )}
            </div>
        </>
    );
}
