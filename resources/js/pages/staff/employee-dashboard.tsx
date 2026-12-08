import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    CheckSquare,
    LogOut,
    Calendar,
    ArrowRight,
    CheckCircle2,
    Lock,
    KeyRound,
    X,
    UserCog,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState, useEffect } from 'react';
import CGLogo from '@/components/cg-logo';

interface Task {
    id: number;
    title: string;
    status: 'todo' | 'in_progress' | 'review' | 'approved';
    due_date: string;
    project: {
        id: number;
        name: string;
        project_manager?: { id: number; name: string } | null;
    };
}

interface DashboardProps {
    tasks: Task[];
    stats: {
        total_tasks: number;
        todo_tasks: number;
        in_progress_tasks: number;
        review_tasks: number;
        approved_tasks: number;
    };
    auth: {
        staff: {
            id: number;
            name: string;
            email: string;
            role: string;
        };
    };
    flash: {
        success?: string;
        error?: string;
    };
}

export default function EmployeeDashboard({
    tasks,
    stats,
    auth,
    flash,
}: DashboardProps) {
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [showChangePassword, setShowChangePassword] = useState(false);
    const [statusFilter, setStatusFilter] = useState<string>('all');

    const changePasswordForm = useForm({
        current_password: '',
        new_password: '',
        new_password_confirmation: '',
    });

    const handleChangePasswordSubmit = (e: FormEvent) => {
        e.preventDefault();
        changePasswordForm.post('/employee/change-password', {
            onSuccess: () => {
                setShowChangePassword(false);
                changePasswordForm.reset();
            },
        });
    };

    const filteredTasks = tasks.filter(
        (task) => statusFilter === 'all' || task.status === statusFilter,
    );

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) {
                return;
            }

            router.reload({
                only: ['tasks', 'stats'],
                // @ts-expect-error -- preserveScroll is accepted at runtime
                preserveScroll: true,
            });
        }, 15000);

        return () => clearInterval(interval);
    }, [isLoggingOut]);

    const handleLogout = () => {
        setIsLoggingOut(true);
        router.post('/staff/logout');
    };

    const getStatusColor = (status: Task['status']) => {
        switch (status) {
            case 'todo':
                return 'bg-slate-800 text-slate-300 border-slate-700';
            case 'in_progress':
                return 'bg-indigo-950 text-indigo-300 border-indigo-900';
            case 'review':
                return 'bg-amber-950 text-amber-300 border-amber-900';
            case 'approved':
                return 'bg-emerald-950 text-emerald-300 border-emerald-900';
        }
    };

    return (
        <>
            <Head title="Employee Workspace" />
            <div className="flex min-h-screen flex-col bg-slate-950 font-sans text-slate-100 md:flex-row">
                {/* Left Sidebar */}
                <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-800 bg-slate-900/40 p-6 backdrop-blur-xl md:w-64 md:border-r md:border-b-0">
                    <div className="space-y-8">
                        <div className="flex items-center gap-3">
                            <CGLogo
                                size={40}
                                className="rounded-xl shadow-lg shadow-amber-500/25"
                            />
                            <div>
                                <h1 className="leading-tight font-bold text-white">
                                    Employee Hub
                                </h1>
                                <span className="text-xs font-medium text-amber-400">
                                    CG Task Flow
                                </span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <Link
                                href="/employee/dashboard"
                                className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-600/10 px-4 py-3 text-sm font-semibold text-amber-400 transition-all"
                            >
                                <CheckSquare className="h-5 w-5" />
                                My Tasks
                            </Link>
                        </nav>
                    </div>

                    <div className="mt-8 border-t border-slate-800 pt-6 md:mt-0">
                        <div className="mb-4 flex items-center gap-3 px-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 font-bold text-slate-300">
                                {auth.staff.name.charAt(0)}
                            </div>
                            <div className="truncate">
                                <p className="truncate text-xs font-semibold text-white">
                                    {auth.staff.name}
                                </p>
                                <p className="truncate text-[10px] text-slate-500">
                                    Employee
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowChangePassword(true)}
                            className="mb-1 flex w-full items-center gap-3 rounded-xl border border-transparent px-4 py-2.5 text-sm font-medium text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                        >
                            <KeyRound className="h-4 w-4" />
                            Change Password
                        </button>
                        <button
                            onClick={handleLogout}
                            className="flex w-full items-center gap-3 rounded-xl border border-transparent px-4 py-2.5 text-sm font-medium text-slate-400 transition-all hover:border-rose-900/30 hover:bg-rose-950/20 hover:text-rose-400"
                        >
                            <LogOut className="h-4 w-4" />
                            Sign Out
                        </button>
                    </div>
                </aside>

                {/* Main Content Area */}
                <main className="flex-1 space-y-8 overflow-y-auto p-6 md:p-10">
                    {/* Header Banner */}
                    <div>
                        <h2 className="text-3xl font-extrabold tracking-tight text-white">
                            My Tasks
                        </h2>
                        <p className="mt-1 text-sm text-slate-400">
                            Work on tasks assigned by your project manager and
                            chat about progress.
                        </p>
                    </div>

                    {flash.success && (
                        <div className="flex items-center gap-3 rounded-xl border border-emerald-900/60 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-400">
                            <CheckSquare className="h-5 w-5 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {/* Stats Counter Row */}
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="mb-1 block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                Total Tasks
                            </span>
                            <h3 className="text-2xl font-bold text-white">
                                {stats.total_tasks}
                            </h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="mb-1 block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                To Do
                            </span>
                            <h3 className="text-2xl font-bold text-white">
                                {stats.todo_tasks}
                            </h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="mb-1 block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                In Progress
                            </span>
                            <h3 className="text-2xl font-bold text-indigo-400">
                                {stats.in_progress_tasks}
                            </h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="mb-1 block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                Completed
                            </span>
                            <h3 className="text-2xl font-bold text-emerald-400">
                                {stats.approved_tasks}
                            </h3>
                        </div>
                    </div>

                    {/* Tasks List */}
                    <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-950">
                        <div className="flex flex-col gap-4 border-b border-slate-800 bg-slate-900/20 p-6 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h3 className="text-lg font-bold text-white">
                                    Assigned Tasks
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Open a task to view details, chat with your
                                    manager and update status.
                                </p>
                            </div>
                            <div className="min-w-[180px]">
                                <select
                                    value={statusFilter}
                                    onChange={(e) =>
                                        setStatusFilter(e.target.value)
                                    }
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                                >
                                    <option value="all">All Statuses</option>
                                    <option value="todo">To Do</option>
                                    <option value="in_progress">
                                        In Progress
                                    </option>
                                    <option value="review">Review</option>
                                    <option value="approved">Approved</option>
                                </select>
                            </div>
                        </div>

                        {filteredTasks.length === 0 ? (
                            <div className="p-12 text-center text-slate-500">
                                <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-slate-700" />
                                <p className="text-sm">
                                    No tasks assigned to you yet.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-800/60">
                                {filteredTasks.map((task) => (
                                    <div
                                        key={task.id}
                                        className="flex items-center justify-between p-5 transition-all hover:bg-slate-900/20"
                                    >
                                        <div>
                                            <h4 className="text-sm font-bold text-white">
                                                {task.title}
                                            </h4>
                                            <div className="mt-1.5 flex flex-wrap items-center gap-3">
                                                <span className="text-[10px] font-semibold tracking-wider text-indigo-400 uppercase">
                                                    {task.project.name}
                                                </span>
                                                <span className="flex items-center gap-1 text-[10px] text-slate-500">
                                                    <UserCog className="h-3 w-3" />
                                                    PM:{' '}
                                                    {task.project
                                                        .project_manager
                                                        ? task.project
                                                              .project_manager
                                                              .name
                                                        : 'N/A'}
                                                </span>
                                                {task.due_date && (
                                                    <span className="flex items-center gap-1 text-[10px] text-slate-500">
                                                        <Calendar className="h-3 w-3" />
                                                        {task.due_date}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            <span
                                                className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${getStatusColor(task.status)}`}
                                            >
                                                {task.status
                                                    .replace('_', ' ')
                                                    .toUpperCase()}
                                            </span>

                                            <Link
                                                href={`/employee/tasks/${task.id}`}
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white"
                                            >
                                                <ArrowRight className="h-4 w-4" />
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* Change Password Modal */}
            {showChangePassword && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="relative w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
                        <button
                            onClick={() => {
                                setShowChangePassword(false);
                                changePasswordForm.reset();
                            }}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white"
                            title="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        <h3 className="mb-2 flex items-center gap-2 text-lg font-bold text-white">
                            <KeyRound className="h-5 w-5 text-amber-400" />
                            Change Password
                        </h3>
                        <p className="mb-6 text-xs text-slate-500">
                            Update your account credentials. Minimum 8
                            characters required.
                        </p>

                        <form
                            onSubmit={handleChangePasswordSubmit}
                            className="space-y-4"
                        >
                            {Object.keys(changePasswordForm.errors).length >
                                0 && (
                                <div className="rounded-xl border border-rose-900/50 bg-rose-950/20 p-3 text-[11px] text-rose-400">
                                    {Object.values(
                                        changePasswordForm.errors,
                                    ).map((err, idx) => (
                                        <p key={idx}>⚠️ {err}</p>
                                    ))}
                                </div>
                            )}

                            <div>
                                <label
                                    className="mb-1.5 block text-xs font-semibold text-slate-300"
                                    htmlFor="current_password"
                                >
                                    Current Password
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Lock className="h-4 w-4" />
                                    </span>
                                    <input
                                        id="current_password"
                                        type="password"
                                        value={
                                            changePasswordForm.data
                                                .current_password
                                        }
                                        onChange={(e) =>
                                            changePasswordForm.setData(
                                                'current_password',
                                                e.target.value,
                                            )
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-3 pl-9 text-xs text-white transition-colors focus:border-amber-500 focus:outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    className="mb-1.5 block text-xs font-semibold text-slate-300"
                                    htmlFor="new_password"
                                >
                                    New Password
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Lock className="h-4 w-4" />
                                    </span>
                                    <input
                                        id="new_password"
                                        type="password"
                                        value={
                                            changePasswordForm.data.new_password
                                        }
                                        onChange={(e) =>
                                            changePasswordForm.setData(
                                                'new_password',
                                                e.target.value,
                                            )
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-3 pl-9 text-xs text-white transition-colors focus:border-amber-500 focus:outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    className="mb-1.5 block text-xs font-semibold text-slate-300"
                                    htmlFor="new_password_confirmation"
                                >
                                    Confirm New Password
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Lock className="h-4 w-4" />
                                    </span>
                                    <input
                                        id="new_password_confirmation"
                                        type="password"
                                        value={
                                            changePasswordForm.data
                                                .new_password_confirmation
                                        }
                                        onChange={(e) =>
                                            changePasswordForm.setData(
                                                'new_password_confirmation',
                                                e.target.value,
                                            )
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-3 pl-9 text-xs text-white transition-colors focus:border-amber-500 focus:outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={changePasswordForm.processing}
                                className="w-full rounded-xl bg-amber-600 py-2.5 text-xs font-bold text-white transition-all hover:bg-amber-500 disabled:opacity-40"
                            >
                                {changePasswordForm.processing
                                    ? 'Updating...'
                                    : 'Update Password'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
