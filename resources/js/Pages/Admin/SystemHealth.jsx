import { Head, router } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';

export default function SystemHealth({ env = {}, pendingJobs = 0, failedJobs = [], failedKb = [] }) {
    return (
        <AppShell title="Super Admin: System & Queue Health" subtitle="Monitor background workers, failed jobs, environment drivers & KB errors">
            <Head title="Admin - System Health" />

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
                {[
                    { label: 'PHP Version', value: env.php_version, color: 'text-sky-700' },
                    { label: 'Laravel', value: env.laravel_version, color: 'text-indigo-700' },
                    { label: 'Database', value: env.db_connection, color: 'text-emerald-700' },
                    { label: 'Queue / Broadcast', value: `${env.queue_connection} / ${env.broadcast_connection}`, color: 'text-slate-800' },
                    { label: 'Pending Jobs', value: pendingJobs, color: pendingJobs > 0 ? 'text-amber-600' : 'text-emerald-600' },
                ].map((c) => (
                    <div key={c.label} className="card-3d p-4">
                        <div className="text-xs font-extrabold uppercase text-slate-500">{c.label}</div>
                        <div className={`text-lg font-black mt-1 ${c.color}`}>{c.value}</div>
                    </div>
                ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
                <div className="card-3d p-6">
                    <div className="flex items-center justify-between gap-2 mb-4">
                        <h2 className="text-base font-extrabold text-slate-900">Failed Queue Jobs ({failedJobs.length})</h2>
                        <div className="flex gap-2">
                            <button type="button" onClick={() => router.post(route('admin.system.retry'))} className="btn-3d-secondary px-3 py-1.5 text-xs">
                                Retry All
                            </button>
                            <button type="button" onClick={() => router.post(route('admin.system.flush'))} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200">
                                Flush
                            </button>
                        </div>
                    </div>
                    {failedJobs.length === 0 ? (
                        <p className="text-sm text-emerald-700 font-semibold">✓ Zero failed jobs — all background queues healthy.</p>
                    ) : (
                        <div className="space-y-2 max-h-72 overflow-y-auto">
                            {failedJobs.map((j) => (
                                <div key={j.id} className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs">
                                    <div className="font-bold text-rose-800">#{j.id} ({j.queue}) • {j.failed_at}</div>
                                    <div className="text-rose-700 line-clamp-2 mt-1">{j.exception}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="card-3d p-6">
                    <h2 className="text-base font-extrabold text-slate-900 mb-4">Failed Knowledge Base Indexing ({failedKb.length})</h2>
                    {failedKb.length === 0 ? (
                        <p className="text-sm text-emerald-700 font-semibold">✓ No failed KB documents across any tenant.</p>
                    ) : (
                        <div className="space-y-2 max-h-72 overflow-y-auto">
                            {failedKb.map((k) => (
                                <div key={k.id} className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                                    <div className="font-bold text-slate-900">{k.business?.name}: {k.title}</div>
                                    <div className="text-amber-800 mt-1">{k.error_message}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppShell>
    );
}
