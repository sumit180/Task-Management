import { Head, Link, useForm, router } from '@inertiajs/react';
import CGLogo from '@/components/cg-logo';
import {
    CheckSquare,
    LogOut,
    Calendar,
    ArrowRight,
    CheckCircle2,
    Lock,
    KeyRound,
    X,
    UserCog
} from 'lucide-react';
import { FormEvent, useState, useEffect } from 'react';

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

export default function EmployeeDashboard({ tasks, stats, auth, flash }: DashboardProps) {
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

    const filteredTasks = tasks.filter(task => statusFilter === 'all' || task.status === statusFilter);

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) return;
            router.reload({
                only: ['tasks', 'stats'],
                // @ts-ignore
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
            case 'todo': return 'bg-slate-800 text-slate-300 border-slate-700';
            case 'in_progress': return 'bg-indigo-950 text-indigo-300 border-indigo-900';
            case 'review': return 'bg-amber-950 text-amber-300 border-amber-900';
            case 'approved': return 'bg-emerald-950 text-emerald-300 border-emerald-900';
        }
    };

    return (
        <>
            <Head title="Employee Workspace" />
            <div className="min-h-screen bg-slate-950 font-sans text-slate-100 flex flex-col md:flex-row">

                {/* Left Sidebar */}
                <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/40 backdrop-blur-xl p-6 flex flex-col justify-between shrink-0">
                    <div className="space-y-8">
                        <div className="flex items-center gap-3">
                            <CGLogo size={40} className="rounded-xl shadow-lg shadow-amber-500/25" />
                            <div>
                                <h1 className="font-bold text-white leading-tight">Employee Hub</h1>
                                <span className="text-xs text-amber-400 font-medium">CG Task Flow</span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <Link
                                href="/employee/dashboard"
                                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-600/10 text-amber-400 border border-amber-500/20 font-semibold text-sm transition-all"
                            >
                                <CheckSquare className="h-5 w-5" />
                                My Tasks
                            </Link>
                        </nav>
                    </div>

                    <div className="pt-6 border-t border-slate-800 mt-8 md:mt-0">
                        <div className="flex items-center gap-3 mb-4 px-2">
                            <div className="h-8 w-8 rounded-lg bg-slate-800 flex items-center justify-center font-bold text-slate-300">
                                {auth.staff.name.charAt(0)}
                            </div>
                            <div className="truncate">
                                <p className="text-xs font-semibold text-white truncate">{auth.staff.name}</p>
                                <p className="text-[10px] text-slate-500 truncate">Employee</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowChangePassword(true)}
                            className="flex w-full items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white border border-transparent transition-all text-sm font-medium mb-1"
                        >
                            <KeyRound className="h-4 w-4" />
                            Change Password
                        </button>
                        <button
                            onClick={handleLogout}
                            className="flex w-full items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:bg-rose-950/20 hover:text-rose-400 border border-transparent hover:border-rose-900/30 transition-all text-sm font-medium"
                        >
                            <LogOut className="h-4 w-4" />
                            Sign Out
                        </button>
                    </div>
                </aside>

                {/* Main Content Area */}
                <main className="flex-1 p-6 md:p-10 overflow-y-auto space-y-8">

                    {/* Header Banner */}
                    <div>
                        <h2 className="text-3xl font-extrabold text-white tracking-tight">My Tasks</h2>
                        <p className="text-sm text-slate-400 mt-1">Work on tasks assigned by your project manager and chat about progress.</p>
                    </div>

                    {flash.success && (
                        <div className="flex items-center gap-3 bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 px-4 py-3 rounded-xl text-sm">
                            <CheckSquare className="h-5 w-5 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {/* Stats Counter Row */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-1">Total Tasks</span>
                            <h3 className="text-2xl font-bold text-white">{stats.total_tasks}</h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-1">To Do</span>
                            <h3 className="text-2xl font-bold text-white">{stats.todo_tasks}</h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-1">In Progress</span>
                            <h3 className="text-2xl font-bold text-indigo-400">{stats.in_progress_tasks}</h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-1">Completed</span>
                            <h3 className="text-2xl font-bold text-emerald-400">{stats.approved_tasks}</h3>
                        </div>
                    </div>

                    {/* Tasks List */}
                    <div className="rounded-3xl border border-slate-800 bg-slate-950 overflow-hidden">
                        <div className="p-6 border-b border-slate-800 bg-slate-900/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                                <h3 className="text-lg font-bold text-white">Assigned Tasks</h3>
                                <p className="text-xs text-slate-500 mt-0.5">Open a task to view details, chat with your manager and update status.</p>
                            </div>
                            <div className="min-w-[180px]">
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2 px-3 text-xs text-white focus:border-amber-500 focus:outline-none"
                                >
                                    <option value="all">All Statuses</option>
                                    <option value="todo">To Do</option>
                                    <option value="in_progress">In Progress</option>
                                    <option value="review">Review</option>
                                    <option value="approved">Approved</option>
                                </select>
                            </div>
                        </div>

                        {filteredTasks.length === 0 ? (
                            <div className="p-12 text-center text-slate-500">
                                <CheckCircle2 className="h-10 w-10 text-slate-700 mx-auto mb-3" />
                                <p className="text-sm">No tasks assigned to you yet.</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-800/60">
                                {filteredTasks.map((task) => (
                                    <div key={task.id} className="p-5 flex items-center justify-between hover:bg-slate-900/20 transition-all">
                                        <div>
                                            <h4 className="font-bold text-white text-sm">{task.title}</h4>
                                            <div className="flex flex-wrap items-center gap-3 mt-1.5">
                                                <span className="text-[10px] font-semibold text-indigo-400 uppercase tracking-wider">
                                                    {task.project.name}
                                                </span>
                                                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                                                    <UserCog className="h-3 w-3" />
                                                    PM: {task.project.project_manager ? task.project.project_manager.name : 'N/A'}
                                                </span>
                                                {task.due_date && (
                                                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                                                        <Calendar className="h-3 w-3" />
                                                        {task.due_date}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            <span className={`text-[9px] font-bold border rounded-full px-2 py-0.5 ${getStatusColor(task.status)}`}>
                                                {task.status.replace('_', ' ').toUpperCase()}
                                            </span>

                                            <Link
                                                href={`/employee/tasks/${task.id}`}
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800"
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
                    <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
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

                        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                            <KeyRound className="h-5 w-5 text-amber-400" />
                            Change Password
                        </h3>
                        <p className="text-xs text-slate-500 mb-6">Update your account credentials. Minimum 8 characters required.</p>

                        <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
                            {Object.keys(changePasswordForm.errors).length > 0 && (
                                <div className="p-3 rounded-xl border border-rose-900/50 bg-rose-950/20 text-[11px] text-rose-400">
                                    {Object.values(changePasswordForm.errors).map((err, idx) => (
                                        <p key={idx}>⚠️ {err}</p>
                                    ))}
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-1.5" htmlFor="current_password">
                                    Current Password
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Lock className="h-4 w-4" />
                                    </span>
                                    <input
                                        id="current_password"
                                        type="password"
                                        value={changePasswordForm.data.current_password}
                                        onChange={(e) => changePasswordForm.setData('current_password', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pl-9 pr-3 text-xs text-white transition-colors focus:border-amber-500 focus:outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-1.5" htmlFor="new_password">
                                    New Password
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Lock className="h-4 w-4" />
                                    </span>
                                    <input
                                        id="new_password"
                                        type="password"
                                        value={changePasswordForm.data.new_password}
                                        onChange={(e) => changePasswordForm.setData('new_password', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pl-9 pr-3 text-xs text-white transition-colors focus:border-amber-500 focus:outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-1.5" htmlFor="new_password_confirmation">
                                    Confirm New Password
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Lock className="h-4 w-4" />
                                    </span>
                                    <input
                                        id="new_password_confirmation"
                                        type="password"
                                        value={changePasswordForm.data.new_password_confirmation}
                                        onChange={(e) => changePasswordForm.setData('new_password_confirmation', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pl-9 pr-3 text-xs text-white transition-colors focus:border-amber-500 focus:outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={changePasswordForm.processing}
                                className="w-full bg-amber-600 hover:bg-amber-500 py-2.5 rounded-xl text-xs font-bold text-white transition-all disabled:opacity-40"
                            >
                                {changePasswordForm.processing ? 'Updating...' : 'Update Password'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
