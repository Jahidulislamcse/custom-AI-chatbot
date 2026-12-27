import { Head, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

export default function BillingPage({ plans = [] }) {
    const { quota } = usePage().props;

    return (
        <AppShell title="Billing & SaaS Plan" subtitle="Current subscription, monthly usage quota, and available upgrades">
            <Head title="Billing & Plan" />
            {quota && (
                <div className="card-3d p-6 mb-6">
                    <div className="text-sm font-extrabold text-slate-900 mb-1">Active Plan: {quota.plan_name}</div>
                    <div className="text-xs text-slate-500">{quota.used} of {quota.limit} monthly AI replies used ({quota.pct}%)</div>
                </div>
            )}
            <div className="grid md:grid-cols-3 gap-4">
                {plans.map((p) => (
                    <div key={p.id} className="card-3d-hover p-5">
                        <div className="text-sm font-extrabold text-sky-600">{p.name}</div>
                        <div className="text-2xl font-black text-slate-900 my-2">৳{Number(p.price_bdt).toLocaleString()}/mo</div>
                        <div className="text-xs text-slate-500 space-y-1">
                            <div>• {p.monthly_message_limit.toLocaleString()} AI replies/mo</div>
                            <div>• {p.max_kb_sources} KB sources • {p.max_agents} agents</div>
                        </div>
                    </div>
                ))}
            </div>
        </AppShell>
    );
}
