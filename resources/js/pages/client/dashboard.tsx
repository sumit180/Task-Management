import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    FolderKanban,
    CheckSquare,
    LogOut,
    PlusCircle,
    Calendar,
    ArrowRight,
    CheckCircle2,
    Bell,
    Check,
    Lock,
    KeyRound,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState, useEffect } from 'react';
import CGLogo from '@/components/cg-logo';
import RichTextEditor from '@/components/rich-text-editor';

interface Project {
    id: number;
    name: string;
}

interface Task {
    id: number;
    title: string;
    description: string;
    status: 'todo' | 'in_progress' | 'review' | 'approved';
    due_date: string;
    project: Project;
}

interface ClientNotification {
    id: number;
    title: string;
    message: string;
    task_id?: number | null;
    project_id?: number | null;
    read_at?: string | null;
    created_at: string;
}

interface DashboardProps {
    projects: Project[];
    tasks: Task[];
    stats: {
        total_projects: number;
        total_tasks: number;
        todo_tasks: number;
        in_progress_tasks: number;
        review_tasks: number;
        approved_tasks: number;
    };
    auth: {
        client: {
            id: number;
            name: string;
            email: string;
            company_name: string;
            notifications: ClientNotification[];
            unread_notifications_count: number;
        };
    };
    flash: {
        success?: string;
        error?: string;
    };
}

export default function ClientDashboard({
    projects,
    tasks,
    stats,
    auth,
    flash,
}: DashboardProps) {
    const [showNotifications, setShowNotifications] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [showChangePassword, setShowChangePassword] = useState(false);

    const changePasswordForm = useForm({
        current_password: '',
        new_password: '',
        new_password_confirmation: '',
    });

    const handleChangePasswordSubmit = (e: FormEvent) => {
        e.preventDefault();
        changePasswordForm.post('/client/change-password', {
            onSuccess: () => {
                setShowChangePassword(false);
                changePasswordForm.reset();
            },
        });
    };

    const [selectedProject, setSelectedProject] = useState<string>('all');

    const filteredTasks = tasks.filter((task) => {
        return (
            selectedProject === 'all' ||
            task.project.id.toString() === selectedProject
        );
    });

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) {
                return;
            }

            router.reload({
                only: ['tasks', 'stats', 'auth'],
                // @ts-expect-error -- preserveScroll is accepted at runtime
                preserveScroll: true,
            });
        }, 15000);

        return () => clearInterval(interval);
    }, [isLoggingOut]);

    const handleMarkRead = (id: number) => {
        router.post(
            `/client/notifications/${id}/read`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const handleNotificationClick = (
        notificationId: number,
        taskId?: number | null,
    ) => {
        setShowNotifications(false);
        router.post(
            `/client/notifications/${notificationId}/read`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (taskId) {
                        router.visit(`/client/tasks/${taskId}`);
                    }
                },
            },
        );
    };

    const handleMarkAllRead = () => {
        router.post(
            '/client/notifications/read-all',
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const taskForm = useForm({
        project_id: '',
        title: '',
        description: '',
        due_date: '',
    });

    const handleLogout = () => {
        setIsLoggingOut(true);
        router.post('/client/logout');
    };

    const handleCreateTask = (e: FormEvent) => {
        e.preventDefault();
        taskForm.post('/client/tasks', {
            onSuccess: () => {
                taskForm.reset();
            },
        });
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
            <Head title="Client Workspace" />
            <div className="flex min-h-screen flex-col bg-slate-950 font-sans text-slate-100 md:flex-row">
                {/* Left Sidebar */}
                <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-800 bg-slate-900/40 p-6 backdrop-blur-xl md:w-64 md:border-r md:border-b-0">
                    <div className="space-y-8">
                        <div className="flex items-center gap-3">
                            <CGLogo
                                size={40}
                                className="rounded-xl shadow-lg shadow-emerald-500/25"
                            />
                            <div>
                                <h1 className="leading-tight font-bold text-white">
                                    Client Hub
                                </h1>
                                <span className="text-xs font-medium text-emerald-400">
                                    CG Task Flow
                                </span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <Link
                                href="/client/dashboard"
                                className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-600/10 px-4 py-3 text-sm font-semibold text-emerald-400 transition-all"
                            >
                                <CheckSquare className="h-5 w-5" />
                                My Dashboard
                            </Link>
                            <Link
                                href="/client/projects"
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                            >
                                <FolderKanban className="h-5 w-5" />
                                Projects Registry
                            </Link>
                        </nav>
                    </div>

                    <div className="mt-8 border-t border-slate-800 pt-6 md:mt-0">
                        <div className="mb-4 flex items-center gap-3 px-2">
                            <div className="bg-slate-850 text-slate-350 flex h-8 w-8 items-center justify-center rounded-lg font-bold">
                                {auth.client.name.charAt(0)}
                            </div>
                            <div className="truncate">
                                <p className="truncate text-xs font-semibold text-white">
                                    {auth.client.name}
                                </p>
                                <p className="truncate text-[10px] text-slate-500">
                                    {auth.client.company_name}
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
                <main className="grid flex-1 gap-8 overflow-y-auto p-6 md:p-10 lg:grid-cols-3">
                    {/* Header Banner - Spans all columns */}
                    <div className="flex items-start justify-between gap-4 lg:col-span-3">
                        <div>
                            <h2 className="text-3xl font-extrabold tracking-tight text-white">
                                Client Dashboard
                            </h2>
                            <p className="mt-1 text-sm text-slate-400">
                                Track task status, register projects, and
                                sign-off on deliverables.
                            </p>
                        </div>

                        <button
                            onClick={() => setShowNotifications(true)}
                            className="text-slate-350 relative inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 transition-all hover:bg-slate-800 hover:text-white"
                        >
                            <Bell className="h-5 w-5" />
                            {auth.client.unread_notifications_count > 0 && (
                                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[9px] font-extrabold text-white shadow-lg shadow-rose-600/30">
                                    {auth.client.unread_notifications_count}
                                </span>
                            )}
                        </button>
                    </div>

                    {flash.success && (
                        <div className="mt-2 flex items-center gap-3 rounded-xl border border-emerald-900/60 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-400 lg:col-span-3">
                            <CheckSquare className="h-5 w-5 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {/* Stats Counter Row */}
                    <div className="grid grid-cols-2 gap-4 lg:col-span-3 lg:grid-cols-4">
                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="mb-1 block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                My Projects
                            </span>
                            <h3 className="text-2xl font-bold text-white">
                                {stats.total_projects}
                            </h3>
                        </div>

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
                                Awaiting Sign-off
                            </span>
                            <h3 className="text-2xl font-bold text-amber-400">
                                {stats.review_tasks}
                            </h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="mb-1 block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                Completed & Approved
                            </span>
                            <h3 className="text-2xl font-bold text-emerald-400">
                                {stats.approved_tasks}
                            </h3>
                        </div>
                    </div>

                    {/* Left Columns: Tasks List */}
                    <div className="space-y-6 lg:col-span-2">
                        <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-950">
                            <div className="flex flex-col gap-4 border-b border-slate-800 bg-slate-900/20 p-6 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h3 className="text-lg font-bold text-white">
                                        Tasks Tracker
                                    </h3>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        Click on tasks to update status, view
                                        uploaded materials and review comments.
                                    </p>
                                </div>
                                <div className="min-w-[180px]">
                                    <select
                                        value={selectedProject}
                                        onChange={(e) =>
                                            setSelectedProject(e.target.value)
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                                    >
                                        <option value="all">
                                            All Projects
                                        </option>
                                        {projects.map((p) => (
                                            <option
                                                key={p.id}
                                                value={p.id.toString()}
                                            >
                                                {p.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {filteredTasks.length === 0 ? (
                                <div className="p-12 text-center text-slate-500">
                                    <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-slate-700" />
                                    <p className="text-sm">
                                        No tasks match the active filters.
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
                                                    href={`/client/tasks/${task.id}`}
                                                    className="hover:bg-slate-850 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
                                                >
                                                    <ArrowRight className="h-4 w-4" />
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Create Task Panel */}
                    <div className="space-y-6">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/20 p-6 backdrop-blur-xl">
                            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
                                <PlusCircle className="h-5 w-5 text-emerald-400" />
                                Create New Task
                            </h3>

                            {projects.length === 0 ? (
                                <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 text-center text-xs text-slate-500">
                                    <p>
                                        You must register a project before you
                                        can create tasks.
                                    </p>
                                    <Link
                                        href="/client/projects"
                                        className="mt-2 block font-semibold text-emerald-400 underline"
                                    >
                                        Register Project
                                    </Link>
                                </div>
                            ) : (
                                <form
                                    onSubmit={handleCreateTask}
                                    className="space-y-4"
                                >
                                    <div>
                                        <label
                                            className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                            htmlFor="project_id"
                                        >
                                            Select Project
                                        </label>
                                        <select
                                            id="project_id"
                                            value={taskForm.data.project_id}
                                            onChange={(e) =>
                                                taskForm.setData(
                                                    'project_id',
                                                    e.target.value,
                                                )
                                            }
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white transition-colors focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                                            required
                                        >
                                            <option value="">
                                                Choose a Project...
                                            </option>
                                            {projects.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                    {p.name}
                                                </option>
                                            ))}
                                        </select>
                                        {taskForm.errors.project_id && (
                                            <p className="mt-1 text-xs text-rose-500">
                                                {taskForm.errors.project_id}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                            htmlFor="title"
                                        >
                                            Task Title
                                        </label>
                                        <input
                                            id="title"
                                            type="text"
                                            value={taskForm.data.title}
                                            onChange={(e) =>
                                                taskForm.setData(
                                                    'title',
                                                    e.target.value,
                                                )
                                            }
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white placeholder-slate-600 transition-colors focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                                            placeholder="Build UI mockup"
                                            required
                                        />
                                        {taskForm.errors.title && (
                                            <p className="mt-1 text-xs text-rose-500">
                                                {taskForm.errors.title}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                            htmlFor="description"
                                        >
                                            Description
                                        </label>
                                        <RichTextEditor
                                            value={taskForm.data.description}
                                            onChange={(val) =>
                                                taskForm.setData(
                                                    'description',
                                                    val,
                                                )
                                            }
                                        />
                                    </div>

                                    <div>
                                        <label
                                            className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                            htmlFor="due_date"
                                        >
                                            Due Date
                                        </label>
                                        <input
                                            id="due_date"
                                            type="date"
                                            value={taskForm.data.due_date}
                                            onChange={(e) =>
                                                taskForm.setData(
                                                    'due_date',
                                                    e.target.value,
                                                )
                                            }
                                            onClick={(e) =>
                                                e.currentTarget.showPicker?.()
                                            }
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white [color-scheme:dark] transition-colors focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={taskForm.processing}
                                        className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition-all duration-200 hover:bg-emerald-500 hover:shadow-emerald-500/30 disabled:opacity-50"
                                    >
                                        {taskForm.processing
                                            ? 'Creating...'
                                            : 'Create Task'}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </main>
            </div>

            {/* Notifications Drawer */}
            {showNotifications && (
                <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-slate-800 bg-slate-900 p-6 shadow-2xl">
                        <div className="mb-6 flex items-center justify-between border-b border-slate-800 pb-4">
                            <div className="flex items-center gap-2">
                                <Bell className="h-5 w-5 text-emerald-400" />
                                <h3 className="text-lg font-bold text-white">
                                    Workspace Alerts
                                </h3>
                                {auth.client.unread_notifications_count > 0 && (
                                    <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                        {auth.client.unread_notifications_count}{' '}
                                        New
                                    </span>
                                )}
                            </div>
                            <button
                                onClick={() => setShowNotifications(false)}
                                className="text-slate-350 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold transition-all hover:bg-slate-700 hover:text-white"
                            >
                                Close
                            </button>
                        </div>

                        {auth.client.notifications.length > 0 && (
                            <div className="mb-4 flex justify-end">
                                <button
                                    onClick={handleMarkAllRead}
                                    className="hover:text-emerald-350 flex items-center gap-1.5 text-xs font-bold text-emerald-400"
                                >
                                    <Check className="h-4 w-4" />
                                    Mark all as read
                                </button>
                            </div>
                        )}

                        <div className="flex-1 space-y-4 overflow-y-auto pr-1">
                            {auth.client.notifications.map((n) => (
                                <div
                                    key={n.id}
                                    className={`rounded-xl border p-4 transition-all duration-200 ${
                                        !n.read_at
                                            ? 'border-emerald-900/40 bg-emerald-950/20 hover:border-emerald-800/60'
                                            : 'border-slate-800/80 bg-slate-950/40 hover:border-slate-700/80'
                                    }`}
                                >
                                    <div className="mb-1.5 flex items-start justify-between gap-2">
                                        <h4 className="text-xs leading-tight font-bold text-white">
                                            {n.title}
                                        </h4>
                                        {!n.read_at && (
                                            <button
                                                onClick={() =>
                                                    handleMarkRead(n.id)
                                                }
                                                className="shrink-0 text-[10px] font-semibold text-emerald-400 hover:text-white"
                                                title="Mark read"
                                            >
                                                Mark read
                                            </button>
                                        )}
                                    </div>
                                    <p className="mb-3 text-[11px] leading-relaxed text-slate-400">
                                        {n.message}
                                    </p>

                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-[9px] text-slate-500">
                                            {new Date(
                                                n.created_at,
                                            ).toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </span>
                                        {n.task_id && (
                                            <button
                                                onClick={() =>
                                                    handleNotificationClick(
                                                        n.id,
                                                        n.task_id,
                                                    )
                                                }
                                                className="flex cursor-pointer items-center gap-1 text-[10px] font-bold text-emerald-400 hover:text-white"
                                            >
                                                View Task{' '}
                                                <ArrowRight className="h-3 w-3" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {auth.client.notifications.length === 0 && (
                                <div className="py-12 text-center text-slate-500">
                                    <Bell className="text-slate-850 mx-auto mb-2 h-8 w-8" />
                                    <p className="text-xs">
                                        No notifications yet.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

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
                            <KeyRound className="h-5 w-5 text-emerald-400" />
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-3 pl-9 text-xs text-white transition-colors focus:border-emerald-500 focus:outline-none"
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-3 pl-9 text-xs text-white transition-colors focus:border-emerald-500 focus:outline-none"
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-3 pl-9 text-xs text-white transition-colors focus:border-emerald-500 focus:outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={changePasswordForm.processing}
                                className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white transition-all hover:bg-emerald-500 disabled:opacity-40"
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
