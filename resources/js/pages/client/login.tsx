import { Head, useForm, Link } from '@inertiajs/react';
import CGLogo from '@/components/cg-logo';
import { Mail, Lock, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface LoginProps {
    flash: {
        success?: string;
        error?: string;
    };
}

export default function ClientLogin({ flash }: LoginProps) {
    const [showPassword, setShowPassword] = useState(false);
    
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/client/login', {
            onFinish: () => reset('password'),
        });
    };

    return (
        <>
            <Head title="Client Login" />
            <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-900 font-sans text-slate-100 p-6">
                
                {/* Back Link */}
                <div className="absolute top-6 left-6 z-10">
                    <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors duration-200">
                        <ArrowLeft className="h-4 w-4" />
                        Back to Portal
                    </Link>
                </div>
 
                <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-emerald-600/20 blur-3xl"></div>
                <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-teal-600/20 blur-3xl"></div>
 
                <div className="relative z-10 w-full max-w-md rounded-3xl border border-slate-800 bg-slate-950/60 p-8 backdrop-blur-2xl shadow-2xl shadow-black/50">
                    {/* Header */}
                    <div className="flex flex-col items-center mb-8">
                        <CGLogo size={56} className="mb-4 rounded-2xl shadow-lg shadow-emerald-500/25" />
                        <h2 className="text-2xl font-bold text-white text-center">CG Task Flow Client</h2>
                        <p className="text-sm text-slate-400 text-center mt-1">Sign in to track projects and tasks</p>
                    </div>

                    {/* Success Alert */}
                    {flash?.success && (
                        <div className="mb-6 p-4 rounded-xl border border-emerald-900/50 bg-emerald-950/20 text-xs text-emerald-400 font-semibold">
                            ✅ {flash.success}
                        </div>
                    )}

                    {/* Error Alerts */}
                    {Object.keys(errors).length > 0 && (
                        <div className="mb-6 p-4 rounded-xl border border-rose-900/50 bg-rose-950/20 text-xs text-rose-400 flex flex-col gap-1">
                            {Object.values(errors).map((err, idx) => (
                                <p key={idx} className="font-semibold">⚠️ {Array.isArray(err) ? err[0] : err}</p>
                            ))}
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={submit} className="space-y-5">
                        <div>
                            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="email">
                                Client Email
                            </label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                    <Mail className="h-5 w-5" />
                                </span>
                                <input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 transition-colors focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                    placeholder="client@example.com"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="password">
                                Password
                            </label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                    <Lock className="h-5 w-5" />
                                </span>
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-11 pr-10 text-sm text-white placeholder-slate-500 transition-colors focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                    placeholder="••••••••"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500 hover:text-white transition-colors"
                                >
                                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between py-1">
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="rounded border-slate-800 bg-slate-900 text-emerald-600 focus:ring-emerald-500 focus:ring-offset-slate-950 h-4 w-4"
                                />
                                <span className="text-xs text-slate-400">Remember session</span>
                            </label>
                            <Link href="/client/forgot-password" className="text-xs text-emerald-405 hover:text-emerald-305 font-semibold transition-colors">
                                Forgot password?
                            </Link>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition-all duration-200 hover:bg-emerald-500 hover:shadow-emerald-500/30 disabled:opacity-50"
                        >
                            {processing ? 'Connecting...' : 'Access Workspace'}
                        </button>
                    </form>

                    <div className="mt-8 rounded-xl border border-slate-800/80 bg-slate-950/40 p-4 text-center">
                        <p className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold mb-1">Registration Note</p>
                        <p className="text-xs text-slate-400 leading-relaxed">
                            Client accounts must be registered by an administrator. Please reach out to your project coordinator if you don't have access.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
