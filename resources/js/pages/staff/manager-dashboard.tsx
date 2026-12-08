import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    FolderKanban,
    CheckSquare,
    LogOut,
    PlusCircle,
    Calendar,
    ArrowRight,
    CheckCircle2,
    Lock,
    KeyRound,
    X,
    UserCheck,
    Building,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState, useEffect } from 'react';
import CGLogo from '@/components/cg-logo';
import RichTextEditor from '@/components/rich-text-editor';

interface Client {
    id: number;
    name: string;
    company_name: string;
}

interface Project {
    id: number;
    name: string;
    status: string;
    client: Client;
    tasks_count: number;
}

interface Employee {
    id: number;
    name: string;
}

interface Task {
    id: number;
    title: string;
    status: 'todo' | 'in_progress' | 'review' | 'approved';
    due_date: string;
    project: { id: number; name: string };
    assigned_staff?: Employee | null;
}

interface DashboardProps {
    projects: Project[];
    tasks: Task[];
    employees: Employee[];
    stats: {
        total_projects: number;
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

export default function ManagerDashboard({
    projects,
    tasks,
    employees,
    stats,
    auth,
    flash,
}: DashboardProps) {
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [showChangePassword, setShowChangePassword] = useState(false);
    const [selectedProject, setSelectedProject] = useState<string>('all');

    const changePasswordForm = useForm({
        current_password: '',
        new_password: '',
        new_password_confirmation: '',
    });

    const handleChangePasswordSubmit = (e: FormEvent) => {
        e.preventDefault();
        changePasswordForm.post('/manager/change-password', {
            onSuccess: () => {
                setShowChangePassword(false);
                changePasswordForm.reset();
            },
        });
    };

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
                only: ['tasks', 'stats', 'projects'],
                // @ts-expect-error -- preserveScroll is accepted at runtime
                preserveScroll: true,
            });
        }, 15000);

        return () => clearInterval(interval);
    }, [isLoggingOut]);

    const taskForm = useForm({
        project_id: '',
        title: '',
        description: '',
        due_date: '',
        assigned_staff_id: '',
    });

    const handleLogout = () => {
        setIsLoggingOut(true);
        router.post('/staff/logout');
    };

    const handleCreateTask = (e: FormEvent) => {
        e.preventDefault();
        taskForm.post('/manager/tasks', {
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
            <Head title="Manager Workspace" />
            <div className="flex min-h-screen flex-col bg-slate-950 font-sans text-slate-100 md:flex-row">
                {/* Left Sidebar */}
                <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-800 bg-slate-900/40 p-6 backdrop-blur-xl md:w-64 md:border-r md:border-b-0">
                    <div className="space-y-8">
                        <div className="flex items-center gap-3">
                            <CGLogo
                                size={40}
                                className="rounded-xl shadow-lg shadow-sky-500/25"
                            />
                            <div>
                                <h1 className="leading-tight font-bold text-white">
                                    Manager Hub
                                </h1>
                                <span className="text-xs font-medium text-sky-400">
                                    CG Task Flow
                                </span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <Link
                                href="/manager/dashboard"
                                className="flex items-center gap-3 rounded-xl border border-sky-500/20 bg-sky-600/10 px-4 py-3 text-sm font-semibold text-sky-400 transition-all"
                            >
                                <CheckSquare className="h-5 w-5" />
                                My Dashboard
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
                                    Project Manager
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
                    {/* Header Banner */}
                    <div className="lg:col-span-3">
                        <h2 className="text-3xl font-extrabold tracking-tight text-white">
                            Manager Dashboard
                        </h2>
                        <p className="mt-1 text-sm text-slate-400">
                            Manage your assigned projects, create tasks and
                            assign them to employees.
                        </p>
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
                                In Progress
                            </span>
                            <h3 className="text-2xl font-bold text-indigo-400">
                                {stats.in_progress_tasks}
                            </h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="mb-1 block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                Approved
                            </span>
                            <h3 className="text-2xl font-bold text-emerald-400">
                                {stats.approved_tasks}
                            </h3>
                        </div>
                    </div>

                    {/* Assigned Projects Row */}
                    <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6 lg:col-span-3">
                        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
                            <FolderKanban className="h-5 w-5 text-sky-400" />
                            My Assigned Projects
                        </h3>
                        {projects.length === 0 ? (
                            <p className="py-8 text-center text-xs text-slate-500">
                                No projects assigned to you yet. Admin will
                                assign projects to you.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {projects.map((project) => (
                                    <div
                                        key={project.id}
                                        className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4 transition-all hover:border-slate-700"
                                    >
                                        <div className="mb-2 flex items-center justify-between gap-2">
                                            <h4 className="truncate text-sm font-bold text-white">
                                                {project.name}
                                            </h4>
                                            <span
                                                className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                                                    project.status ===
                                                    'completed'
                                                        ? 'border-emerald-900 bg-emerald-950/60 text-emerald-400'
                                                        : 'border-indigo-900 bg-indigo-950/60 text-indigo-400'
                                                }`}
                                            >
                                                {project.status}
                                            </span>
                                        </div>
                                        <p className="mb-1 flex items-center gap-1 text-[11px] text-slate-500">
                                            <Building className="h-3 w-3" />
                                            {project.client?.name} (
                                            {project.client?.company_name})
                                        </p>
                                        <p className="text-[11px] font-semibold text-slate-400">
                                            {project.tasks_count} tasks
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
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
                                        Open a task to assign employees, chat
                                        with them and update status.
                                    </p>
                                </div>
                                <div className="min-w-[180px]">
                                    <select
                                        value={selectedProject}
                                        onChange={(e) =>
                                            setSelectedProject(e.target.value)
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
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
                                                    <span className="flex items-center gap-1 text-[10px] text-slate-500">
                                                        <UserCheck className="h-3 w-3" />
                                                        {task.assigned_staff
                                                            ? task
                                                                  .assigned_staff
                                                                  .name
                                                            : 'Unassigned'}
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
                                                    href={`/manager/tasks/${task.id}`}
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
                    </div>

                    {/* Right Column: Create Task Panel */}
                    <div className="space-y-6">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/20 p-6 backdrop-blur-xl">
                            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
                                <PlusCircle className="h-5 w-5 text-sky-400" />
                                Create New Task
                            </h3>

                            {projects.length === 0 ? (
                                <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 text-center text-xs text-slate-500">
                                    <p>
                                        No projects assigned to you yet. Once
                                        Admin assigns a project, you can create
                                        tasks here.
                                    </p>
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
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white transition-colors focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:outline-none"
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
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white placeholder-slate-600 transition-colors focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:outline-none"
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
                                            htmlFor="assigned_staff_id"
                                        >
                                            Assign Employee
                                        </label>
                                        <select
                                            id="assigned_staff_id"
                                            value={
                                                taskForm.data.assigned_staff_id
                                            }
                                            onChange={(e) =>
                                                taskForm.setData(
                                                    'assigned_staff_id',
                                                    e.target.value,
                                                )
                                            }
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white transition-colors focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:outline-none"
                                        >
                                            <option value="">
                                                Assign Later...
                                            </option>
                                            {employees.map((emp) => (
                                                <option
                                                    key={emp.id}
                                                    value={emp.id}
                                                >
                                                    {emp.name}
                                                </option>
                                            ))}
                                        </select>
                                        {taskForm.errors.assigned_staff_id && (
                                            <p className="mt-1 text-xs text-rose-500">
                                                {
                                                    taskForm.errors
                                                        .assigned_staff_id
                                                }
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
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white [color-scheme:dark] transition-colors focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:outline-none"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={taskForm.processing}
                                        className="inline-flex w-full items-center justify-center rounded-xl bg-sky-600 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-500/20 transition-all duration-200 hover:bg-sky-500 hover:shadow-sky-500/30 disabled:opacity-50"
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
                            <KeyRound className="h-5 w-5 text-sky-400" />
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-3 pl-9 text-xs text-white transition-colors focus:border-sky-500 focus:outline-none"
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-3 pl-9 text-xs text-white transition-colors focus:border-sky-500 focus:outline-none"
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-3 pl-9 text-xs text-white transition-colors focus:border-sky-500 focus:outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={changePasswordForm.processing}
                                className="w-full rounded-xl bg-sky-600 py-2.5 text-xs font-bold text-white transition-all hover:bg-sky-500 disabled:opacity-40"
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
