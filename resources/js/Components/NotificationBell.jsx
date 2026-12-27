import { useEffect, useState } from 'react';
import { router, usePage } from '@inertiajs/react';

const TYPE_STYLES = {
    handover: 'bg-amber-50 text-amber-700 border-amber-200',
    new_lead: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    quota_warning: 'bg-rose-50 text-rose-700 border-rose-200',
    webhook_error: 'bg-red-50 text-red-700 border-red-200',
};

export default function NotificationBell() {
    const { auth, notifications } = usePage().props;
    const [open, setOpen] = useState(false);
    const [filter, setFilter] = useState('all');
    const [items, setItems] = useState(notifications?.items || []);
    const [unread, setUnread] = useState(notifications?.unread_count || 0);

    useEffect(() => {
        setItems(notifications?.items || []);
        setUnread(notifications?.unread_count || 0);
    }, [notifications]);

    useEffect(() => {
        const businessId = auth?.user?.business_id;
        if (!businessId || !window.Echo) return;

        const channel = window.Echo.private(`business.${businessId}.notifications`);
        channel.listen('.tenant.notification', (payload) => {
            setItems((prev) => [payload, ...prev].slice(0, 8));
            setUnread((c) => c + 1);
        });

        return () => {
            window.Echo.leave(`business.${businessId}.notifications`);
        };
    }, [auth?.user?.business_id]);

    const markRead = (item) => {
        window.axios.post(route('notifications.read', item.id)).then(() => {
            setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read_at: new Date().toISOString() } : n)));
            if (!item.read_at) setUnread((c) => Math.max(0, c - 1));
            if (item.action_url) {
                setOpen(false);
                router.visit(item.action_url);
            }
        });
    };

    const markAllRead = () => {
        window.axios.post(route('notifications.readAll')).then(() => {
            setItems((prev) => prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() })));
            setUnread(0);
        });
    };

    const visibleItems = filter === 'unread' ? items.filter((n) => !n.read_at) : items;

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className="btn-3d-secondary relative w-10 h-10 p-0"
                aria-label="Notifications"
            >
                <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                </svg>
                {unread > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow">
                        {unread > 9 ? '9+' : unread}
                    </span>
                )}
            </button>

            {open && (
                <div className="card-3d absolute right-0 mt-2 w-80 sm:w-96 z-50 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/80">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-extrabold text-slate-900">Notifications</span>
                            <div className="flex bg-slate-200/70 rounded-lg p-0.5 text-[11px] font-bold">
                                <button
                                    type="button"
                                    onClick={() => setFilter('all')}
                                    className={`px-2 py-0.5 rounded-md ${filter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
                                >
                                    All
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFilter('unread')}
                                    className={`px-2 py-0.5 rounded-md ${filter === 'unread' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
                                >
                                    Unread
                                </button>
                            </div>
                        </div>
                        {unread > 0 && (
                            <button type="button" onClick={markAllRead} className="text-xs font-bold text-sky-600 hover:text-sky-700">
                                Mark all read
                            </button>
                        )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {visibleItems.length === 0 ? (
                            <div className="px-4 py-8 text-center text-sm text-slate-400">
                                No notifications yet. Live alerts for handovers, leads, and quotas appear here.
                            </div>
                        ) : (
                            visibleItems.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => markRead(item)}
                                    className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition flex flex-col gap-1 ${
                                        !item.read_at ? 'bg-sky-50/60' : ''
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border ${TYPE_STYLES[item.type] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                            {item.type.replace('_', ' ')}
                                        </span>
                                        {!item.read_at && <span className="w-2 h-2 rounded-full bg-sky-500" />}
                                    </div>
                                    <div className="text-sm font-bold text-slate-900">{item.title}</div>
                                    {item.body && <div className="text-xs text-slate-500 line-clamp-2">{item.body}</div>}
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
