import { useState } from 'react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function Login({ status, canResetPassword }) {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout heading="Welcome back" subheading="Sign in to your AI Chatbot workspace">
            <Head title="Log in" />

            {status && (
                <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-700">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="email" className="block text-sm font-bold text-slate-800 mb-1.5">
                        Email Address
                    </label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        autoComplete="username"
                        autoFocus
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="you@company.com"
                        className="input-3d"
                    />
                    {errors.email && <p className="mt-1.5 text-xs text-rose-600">{errors.email}</p>}
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="password" className="block text-sm font-bold text-slate-800">
                            Password
                        </label>
                        {canResetPassword && (
                            <Link href={route('password.request')} className="text-xs font-bold text-sky-600 hover:text-sky-700">
                                Forgot password?
                            </Link>
                        )}
                    </div>
                    <div className="relative">
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={data.password}
                            autoComplete="current-password"
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="••••••••"
                            className="input-3d pr-16"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-slate-800"
                        >
                            {showPassword ? 'Hide' : 'Show'}
                        </button>
                    </div>
                    {errors.password && <p className="mt-1.5 text-xs text-rose-600">{errors.password}</p>}
                </div>

                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                        type="checkbox"
                        name="remember"
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                        className="rounded border-slate-300 text-sky-600 focus:ring-sky-500/30"
                    />
                    Keep me signed in
                </label>

                <button type="submit" disabled={processing} className="btn-3d w-full py-3.5 text-[15px] disabled:opacity-50">
                    {processing ? 'Signing in...' : 'Sign In to Workspace'}
                </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
                New business?{' '}
                <Link href={route('register')} className="text-sky-600 font-bold hover:text-sky-700">
                    Create an account
                </Link>
            </p>
        </GuestLayout>
    );
}
