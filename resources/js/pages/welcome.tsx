import { Head, Link } from '@inertiajs/react';
import { ShieldCheck, UserCheck, Layers } from 'lucide-react';
import CGLogo from '@/components/cg-logo';

export default function Welcome() {
    return (
        <>
            <Head title="Modern Task Management" />
            <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-900 p-6 font-sans text-slate-100">
                {/* Decorative background shapes */}
                <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-violet-600/30 blur-3xl"></div>
                <div className="absolute -right-40 -bottom-40 h-96 w-96 rounded-full bg-emerald-600/30 blur-3xl"></div>

                {/* App Brand Header */}
                <div className="relative z-10 mb-4 flex items-center gap-3">
                    <CGLogo
                        size={48}
                        className="rounded-2xl shadow-lg shadow-violet-500/25"
                    />
                    <div>
                        <h1 className="bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
                            CG Task Flow
                        </h1>
                        <p className="text-xs font-medium tracking-wider text-indigo-400 uppercase">
                            Workspace Portal
                        </p>
                    </div>
                </div>

                <p className="relative z-10 mb-12 max-w-md text-center text-sm text-slate-400">
                    Collaborate effortlessly. Track progress, share approvals,
                    upload resources, and manage feedback in real-time.
                </p>

                {/* Grid for Selection Cards */}
                <div className="relative z-10 grid w-full max-w-3xl gap-6 md:grid-cols-2">
                    {/* Admin Portal Card */}
                    <div className="group relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/40 p-8 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-violet-500/50 hover:shadow-2xl hover:shadow-violet-500/10">
                        <div className="absolute inset-0 bg-gradient-to-br from-violet-600/10 to-indigo-600/0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>

                        <div className="relative z-10 flex h-full flex-col justify-between">
                            <div>
                                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-violet-400 transition-transform duration-300 group-hover:scale-110">
                                    <ShieldCheck className="h-6 w-6" />
                                </div>
                                <h3 className="mb-2 text-xl font-bold text-white">
                                    Admin Portal
                                </h3>
                                <p className="mb-6 text-sm leading-relaxed text-slate-400">
                                    Register new clients, review project
                                    milestones, update task status, and upload
                                    screenshots or videos for client approvals.
                                </p>
                            </div>

                            <Link
                                href="/admin/login"
                                className="inline-flex w-full items-center justify-center rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 transition-all duration-200 hover:bg-violet-500 hover:shadow-violet-500/30"
                            >
                                Admin Login
                            </Link>
                        </div>
                    </div>

                    {/* Client Workspace Card */}
                    <div className="group relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/40 p-8 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-500/10">
                        <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/10 to-teal-600/0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>

                        <div className="relative z-10 flex h-full flex-col justify-between">
                            <div>
                                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-emerald-400 transition-transform duration-300 group-hover:scale-110">
                                    <UserCheck className="h-6 w-6" />
                                </div>
                                <h3 className="mb-2 text-xl font-bold text-white">
                                    Client Workspace
                                </h3>
                                <p className="mb-6 text-sm leading-relaxed text-slate-400">
                                    Create projects and tasks, track ongoing
                                    items, submit feedback, view uploaded media
                                    resources, and sign-off on deliverables.
                                </p>
                            </div>

                            <Link
                                href="/client/login"
                                className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition-all duration-200 hover:bg-emerald-500 hover:shadow-emerald-500/30"
                            >
                                Client Login
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Footer Credits */}
                <div className="relative z-10 mt-16 flex items-center gap-1.5 text-xs text-slate-500">
                    <Layers className="h-3.5 w-3.5" />
                    <span>
                        CG Task Flow &copy; 2026 developed and copyright by
                        Computer Gyani.
                    </span>
                </div>
            </div>
        </>
    );
}
