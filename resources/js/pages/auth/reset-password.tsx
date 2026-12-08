import { Head, useForm, router } from '@inertiajs/react';
import { Mail, Lock, KeyRound, Eye, EyeOff } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState, useEffect } from 'react';
import CGLogo from '@/components/cg-logo';

interface ResetPasswordProps {
    guard: 'admin' | 'client' | 'staff';
    email: string;
    flash?: {
        success?: string;
        error?: string;
    };
}

export default function ResetPassword({
    guard,
    email,
    flash,
}: ResetPasswordProps) {
    const [showPassword, setShowPassword] = useState(false);
    const [resendTimer, setResendTimer] = useState(0);
    const [resending, setResending] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        email: email || '',
        otp: '',
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        let interval: any;

        if (resendTimer > 0) {
            interval = setInterval(() => {
                setResendTimer((prev) => prev - 1);
            }, 1000);
        }

        return () => clearInterval(interval);
    }, [resendTimer]);

    const handleResend = () => {
        if (!data.email) {
            alert('Please enter your email address first.');

            return;
        }

        setResending(true);
        router.post(
            `/${guard}/forgot-password`,
            { email: data.email },
            {
                preserveScroll: true,
                onFinish: () => {
                    setResending(false);
                    setResendTimer(60);
                },
            },
        );
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post(`/${guard}/reset-password`);
    };

    const displayGuard = guard.charAt(0).toUpperCase() + guard.slice(1);

    return (
        <>
            <Head title={`Reset Password - CG Task Flow`} />
            <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-900 p-6 font-sans text-slate-100">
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
                            {displayGuard} Reset Password
                        </h2>
                        <p className="mt-2 text-center text-xs leading-relaxed text-slate-400">
                            Enter the 6-digit verification code sent to your
                            email along with your new password to verify and
                            reset your account access.
                        </p>
                    </div>

                    {/* Success Alert */}
                    {flash?.success && (
                        <div className="mb-6 rounded-xl border border-emerald-900/50 bg-emerald-950/20 p-4 text-center text-xs font-semibold text-emerald-400">
                            ✅ {flash.success}
                        </div>
                    )}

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
                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label
                                className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                htmlFor="email"
                            >
                                Email Address
                            </label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                    <Mail className="h-4 w-4" />
                                </span>
                                <input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData('email', e.target.value)
                                    }
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2.5 pr-4 pl-10 text-xs text-white placeholder-slate-500 transition-colors focus:border-violet-500 focus:outline-none"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                htmlFor="otp"
                            >
                                6-Digit OTP Code
                            </label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                    <KeyRound className="h-4 w-4" />
                                </span>
                                <input
                                    id="otp"
                                    type="text"
                                    maxLength={6}
                                    value={data.otp}
                                    onChange={(e) =>
                                        setData(
                                            'otp',
                                            e.target.value.replace(/\D/g, ''),
                                        )
                                    }
                                    className="placeholder-slate-650 block w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2.5 pr-4 pl-10 text-center font-mono text-xs font-bold tracking-[6px] text-white transition-colors focus:border-violet-500 focus:outline-none"
                                    placeholder="000000"
                                    required
                                />
                            </div>
                            <div className="mt-2 flex items-center justify-between px-1">
                                <span className="text-[10px] text-slate-500">
                                    Didn't receive the code?
                                </span>
                                <button
                                    type="button"
                                    disabled={resendTimer > 0 || resending}
                                    onClick={handleResend}
                                    className="text-[10px] font-bold text-violet-400 transition-all hover:text-violet-300 hover:underline disabled:text-slate-500"
                                >
                                    {resendTimer > 0
                                        ? `Resend in ${resendTimer}s`
                                        : resending
                                          ? 'Sending...'
                                          : 'Resend OTP'}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label
                                className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                htmlFor="password"
                            >
                                New Password
                            </label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                    <Lock className="h-4 w-4" />
                                </span>
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={data.password}
                                    onChange={(e) =>
                                        setData('password', e.target.value)
                                    }
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2.5 pr-10 pl-10 text-xs text-white placeholder-slate-500 transition-colors focus:border-violet-500 focus:outline-none"
                                    placeholder="••••••••"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500 hover:text-white"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-4 w-4" />
                                    ) : (
                                        <Eye className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label
                                className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                htmlFor="password_confirmation"
                            >
                                Confirm New Password
                            </label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                    <Lock className="h-4 w-4" />
                                </span>
                                <input
                                    id="password_confirmation"
                                    type={showPassword ? 'text' : 'password'}
                                    value={data.password_confirmation}
                                    onChange={(e) =>
                                        setData(
                                            'password_confirmation',
                                            e.target.value,
                                        )
                                    }
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2.5 pr-10 pl-10 text-xs text-white placeholder-slate-500 transition-colors focus:border-violet-500 focus:outline-none"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 transition-all duration-200 hover:bg-violet-500 hover:shadow-violet-500/30 disabled:opacity-50"
                        >
                            Reset Password
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
