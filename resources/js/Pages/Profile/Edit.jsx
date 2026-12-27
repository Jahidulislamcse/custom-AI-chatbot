import AppShell from '@/Layouts/AppShell';
import { Head, usePage } from '@inertiajs/react';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({ mustVerifyEmail, status }) {
    const isSuperAdmin = usePage().props.auth?.user?.role === 'super_admin';

    return (
        <AppShell title="My Profile" subtitle="Manage your account details and profile avatar">
            <Head title="Profile" />

            <div className={isSuperAdmin ? 'grid lg:grid-cols-2 gap-6 max-w-6xl items-start' : 'max-w-3xl'}>
                <div className="card-3d p-6 border-t-4 border-t-indigo-600">
                    <UpdateProfileInformationForm
                        mustVerifyEmail={mustVerifyEmail}
                        status={status}
                        className="max-w-xl"
                    />
                </div>

                {isSuperAdmin && (
                    <div className="card-3d p-6 border-t-4 border-t-emerald-600">
                        <UpdatePasswordForm className="max-w-xl" />
                    </div>
                )}
            </div>
        </AppShell>
    );
}
