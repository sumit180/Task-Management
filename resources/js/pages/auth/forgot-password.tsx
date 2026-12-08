import { Head, useForm, Link } from '@inertiajs/react';
import { Mail, ArrowLeft, KeyRound } from 'lucide-react';
import type { FormEvent } from 'react';
import CGLogo from '@/components/cg-logo';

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
            <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-900 p-6 font-sans text-slate-100">
                {/* Back Link */}
                <div className="absolute top-6 left-6 z-10">
                    <Link
                        href={`/${guard}/login`}
                        className="inline-flex items-center gap-2 text-sm text-slate-400 transition-colors duration-200 hover:text-white"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Login
                    </Link>
                </div>

                <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl"></div>
                <div className="absolute -right-40 -bottom-40 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl"></div>

                <div className="relative z-10 w-full max-w-md rounded-3xl border border-slate-800 bg-slate-950/60 p-8 shadow-2xl shadow-black/50 backdrop-blur-2xl">
                    {/* Header */}
                    <div className="mb-8 flex flex-col items-center">
                        <CGLogo
                            size={56}
                            className="mb-4 rounded-2xl shadow-lg shadow-violet-500/25"
                        />
                        <h2 className="text-center text-2xl font-bold text-white">
                            {displayGuard} Password Recovery
                        </h2>
                        <p className="mt-2 text-center text-xs leading-relaxed text-slate-400">
                            Enter your registered email address below. We will
                            send you a 6-digit OTP verification code to reset
                            your password.
                        </p>
                    </div>

                    {/* Error Alerts */}
                    {Object.keys(errors).length > 0 && (
                        <div className="mb-6 flex flex-col gap-1 rounded-xl border border-rose-900/50 bg-rose-950/20 p-4 text-xs text-rose-400">
                            {Object.values(errors).map((err, idx) => (
                                <p key={idx} className="font-semibold">
                                    ⚠️ {Array.isArray(err) ? err[0] : err}
                                </p>
                            ))}
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={submit} className="space-y-6">
                        <div>
                            <label
                                className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                htmlFor="email"
                            >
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
                                    onChange={(e) =>
                                        setData('email', e.target.value)
                                    }
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3.5 pr-4 pl-11 text-sm text-white placeholder-slate-500 transition-colors focus:border-violet-500 focus:ring-1 focus:ring-violet-500 focus:outline-none"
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
                            {processing
                                ? 'Sending code...'
                                : 'Send Verification OTP'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
