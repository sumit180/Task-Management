import { Head, useForm, Link } from '@inertiajs/react';
import CGLogo from '@/components/cg-logo';
import { Mail, ArrowLeft, KeyRound } from 'lucide-react';
import { FormEvent } from 'react';

interface ForgotPasswordProps {
    guard: 'admin' | 'client' | 'staff';
}

export default function ForgotPassword({ guard }: ForgotPasswordProps) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post(`/${guard}/forgot-password`);
    };

    const displayGuard = guard.charAt(0).toUpperCase() + guard.slice(1);

    return (
        <>
            <Head title={`Forgot Password - CG Task Flow`} />
            <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-900 font-sans text-slate-100 p-6">
                
                {/* Back Link */}
                <div className="absolute top-6 left-6 z-10">
                    <Link href={`/${guard}/login`} className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors duration-200">
                        <ArrowLeft className="h-4 w-4" />
                        Back to Login
                    </Link>
                </div>

                <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl"></div>
                <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl"></div>

                <div className="relative z-10 w-full max-w-md rounded-3xl border border-slate-800 bg-slate-950/60 p-8 backdrop-blur-2xl shadow-2xl shadow-black/50">
                    {/* Header */}
                    <div className="flex flex-col items-center mb-8">
                        <CGLogo size={56} className="mb-4 rounded-2xl shadow-lg shadow-violet-500/25" />
                        <h2 className="text-2xl font-bold text-white text-center">{displayGuard} Password Recovery</h2>
                        <p className="text-xs text-slate-400 text-center mt-2 leading-relaxed">
                            Enter your registered email address below. We will send you a 6-digit OTP verification code to reset your password.
                        </p>
                    </div>

                    {/* Error Alerts */}
                    {Object.keys(errors).length > 0 && (
                        <div className="mb-6 p-4 rounded-xl border border-rose-900/50 bg-rose-950/20 text-xs text-rose-400 flex flex-col gap-1">
                            {Object.values(errors).map((err, idx) => (
                                <p key={idx} className="font-semibold">⚠️ {Array.isArray(err) ? err[0] : err}</p>
                            ))}
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={submit} className="space-y-6">
                        <div>
                            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="email">
                                Email Address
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
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-500 transition-colors focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                                    placeholder="your-email@example.com"
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 transition-all duration-200 hover:bg-violet-500 hover:shadow-violet-500/30 disabled:opacity-50"
                        >
                            <KeyRound className="h-4 w-4" />
                            {processing ? 'Sending code...' : 'Send Verification OTP'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
