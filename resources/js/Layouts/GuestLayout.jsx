import { Link } from '@inertiajs/react';

export default function GuestLayout({ children, heading, subheading }) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-sky-100/70 via-slate-100 to-indigo-100/80 text-slate-900 flex">
            {/* Left Light 3D Showcase Panel (Desktop) */}
            <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-sky-100 via-indigo-50 to-cyan-100 p-12 flex-col justify-between border-r-2 border-slate-200">
                <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-200/40 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-indigo-200/45 blur-3xl pointer-events-none" />

                <Link href="/" className="relative z-10 flex items-center gap-3 w-fit group">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white font-black text-lg shadow-[0_8px_20px_-4px_rgba(14,165,233,0.5),inset_0_1px_1px_rgba(255,255,255,0.4)] group-hover:-translate-y-0.5 transition">
                        AI
                    </div>
                    <div>
                        <div className="font-extrabold text-lg text-slate-900 leading-tight">ChatBot SaaS</div>
                        <div className="text-[11px] text-sky-600 font-bold tracking-wider uppercase">Omnichannel Platform</div>
                    </div>
                </Link>

                <div className="relative z-10 max-w-md space-y-6">
                    <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white text-sky-700 border border-sky-200 shadow-sm">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        24/7 AI Support + Lead Automation
                    </span>
                    <h2 className="text-3xl font-black text-slate-900 leading-snug">
                        One unified AI inbox for Website, Messenger &amp; Instagram.
                    </h2>
                    <p className="text-base text-slate-700 font-medium leading-relaxed">
                        Train on your business PDFs &amp; FAQs, capture leads automatically into your CRM, and hand over to human agents in real time.
                    </p>

                    <div className="grid grid-cols-3 gap-3.5 pt-2">
                        <div className="card-3d p-4 bg-gradient-to-br from-white to-sky-50 border-sky-200">
                            <div className="text-xl font-black text-sky-700">24/7</div>
                            <div className="text-xs font-bold text-slate-600">Instant AI Replies</div>
                        </div>
                        <div className="card-3d p-4 bg-gradient-to-br from-white to-emerald-50 border-emerald-200">
                            <div className="text-xl font-black text-emerald-700">3-in-1</div>
                            <div className="text-xs font-bold text-slate-600">Web • FB • IG</div>
                        </div>
                        <div className="card-3d p-4 bg-gradient-to-br from-white to-indigo-50 border-indigo-200">
                            <div className="text-xl font-black text-indigo-700">&lt;1s</div>
                            <div className="text-xs font-bold text-slate-600">Live Handover</div>
                        </div>
                    </div>
                </div>

                <div className="relative z-10 text-xs font-medium text-slate-400">
                    Multi-Tenant SaaS • Laravel 12 + Inertia React + Reverb
                </div>
            </div>

            {/* Right 3D Form Panel */}
            <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10 relative">
                <div className="w-full max-w-md">
                    <div className="lg:hidden flex items-center gap-2.5 mb-8">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white font-black shadow-md">
                            AI
                        </div>
                        <span className="font-extrabold text-lg text-slate-900">ChatBot SaaS</span>
                    </div>

                    <div className="card-3d p-7 sm:p-8">
                        {heading && (
                            <div className="mb-6">
                                <h1 className="text-2xl font-black text-slate-900 tracking-tight">{heading}</h1>
                                {subheading && <p className="text-[15px] font-medium text-slate-600 mt-1">{subheading}</p>}
                            </div>
                        )}
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
