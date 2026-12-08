import { Head, Link, useForm, router } from '@inertiajs/react';
import CGLogo from '@/components/cg-logo';
import { 
    FolderKanban, 
    CheckSquare, 
    LogOut, 
    PlusCircle,
    Calendar,
    ArrowRight,
    Play,
    CheckCircle2,
    Bell,
    Check,
    Lock,
    KeyRound,
    X
} from 'lucide-react';
import { FormEvent, useState, useEffect } from 'react';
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

export default function ClientDashboard({ projects, tasks, stats, auth, flash }: DashboardProps) {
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

    const filteredTasks = tasks.filter(task => {
        return selectedProject === 'all' || task.project.id.toString() === selectedProject;
    });

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) return;
            router.reload({
                only: ['tasks', 'stats', 'auth'],
                // @ts-ignore
                preserveScroll: true,
            });
        }, 15000);

        return () => clearInterval(interval);
    }, [isLoggingOut]);

    const handleMarkRead = (id: number) => {
        router.post(`/client/notifications/${id}/read`, {}, {
            preserveScroll: true,
        });
    };

    const handleNotificationClick = (notificationId: number, taskId?: number | null) => {
        setShowNotifications(false);
        router.post(`/client/notifications/${notificationId}/read`, {}, {
            preserveScroll: true,
            onSuccess: () => {
                if (taskId) {
                    router.visit(`/client/tasks/${taskId}`);
                }
            }
        });
    };

    const handleMarkAllRead = () => {
        router.post('/client/notifications/read-all', {}, {
            preserveScroll: true,
        });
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
            }
        });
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
            <Head title="Client Workspace" />
            <div className="min-h-screen bg-slate-950 font-sans text-slate-100 flex flex-col md:flex-row">
                
                {/* Left Sidebar */}
                <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/40 backdrop-blur-xl p-6 flex flex-col justify-between shrink-0">
                    <div className="space-y-8">
                        <div className="flex items-center gap-3">
                            <CGLogo size={40} className="rounded-xl shadow-lg shadow-emerald-500/25" />
                            <div>
                                <h1 className="font-bold text-white leading-tight">Client Hub</h1>
                                <span className="text-xs text-emerald-400 font-medium">CG Task Flow</span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <Link 
                                href="/client/dashboard" 
                                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 font-semibold text-sm transition-all"
                            >
                                <CheckSquare className="h-5 w-5" />
                                My Dashboard
                            </Link>
                            <Link 
                                href="/client/projects" 
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition-all text-sm"
                            >
                                <FolderKanban className="h-5 w-5" />
                                Projects Registry
                            </Link>
                        </nav>
                    </div>

                    <div className="pt-6 border-t border-slate-800 mt-8 md:mt-0">
                        <div className="flex items-center gap-3 mb-4 px-2">
                            <div className="h-8 w-8 rounded-lg bg-slate-850 flex items-center justify-center font-bold text-slate-350">
                                {auth.client.name.charAt(0)}
                            </div>
                            <div className="truncate">
                                <p className="text-xs font-semibold text-white truncate">{auth.client.name}</p>
                                <p className="text-[10px] text-slate-500 truncate">{auth.client.company_name}</p>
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
                <main className="flex-1 p-6 md:p-10 overflow-y-auto grid lg:grid-cols-3 gap-8">
                    
                    {/* Header Banner - Spans all columns */}
                    <div className="lg:col-span-3 flex justify-between items-start gap-4">
                        <div>
                            <h2 className="text-3xl font-extrabold text-white tracking-tight">Client Dashboard</h2>
                            <p className="text-sm text-slate-400 mt-1">Track task status, register projects, and sign-off on deliverables.</p>
                        </div>

                        <button
                            onClick={() => setShowNotifications(true)}
                            className="inline-flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 h-[42px] w-[42px] text-slate-350 hover:text-white relative transition-all shrink-0"
                        >
                            <Bell className="h-5 w-5" />
                            {auth.client.unread_notifications_count > 0 && (
                                <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-extrabold h-5 min-w-5 px-1.5 flex items-center justify-center rounded-full shadow-lg shadow-rose-600/30">
                                    {auth.client.unread_notifications_count}
                                </span>
                            )}
                        </button>
                    </div>

                    {flash.success && (
                        <div className="lg:col-span-3 mt-2 flex items-center gap-3 bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 px-4 py-3 rounded-xl text-sm">
                            <CheckSquare className="h-5 w-5 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {/* Stats Counter Row */}
                    <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-1">My Projects</span>
                            <h3 className="text-2xl font-bold text-white">{stats.total_projects}</h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-1">Total Tasks</span>
                            <h3 className="text-2xl font-bold text-white">{stats.total_tasks}</h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-1">Awaiting Sign-off</span>
                            <h3 className="text-2xl font-bold text-amber-400">{stats.review_tasks}</h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-1">Completed & Approved</span>
                            <h3 className="text-2xl font-bold text-emerald-400">{stats.approved_tasks}</h3>
                        </div>
                    </div>

                    {/* Left Columns: Tasks List */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="rounded-3xl border border-slate-800 bg-slate-950 overflow-hidden">
                            <div className="p-6 border-b border-slate-800 bg-slate-900/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                <div>
                                    <h3 className="text-lg font-bold text-white">Tasks Tracker</h3>
                                    <p className="text-xs text-slate-500 mt-0.5">Click on tasks to update status, view uploaded materials and review comments.</p>
                                </div>
                                <div className="min-w-[180px]">
                                    <select
                                        value={selectedProject}
                                        onChange={(e) => setSelectedProject(e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2 px-3 text-xs text-white focus:border-emerald-500 focus:outline-none"
                                    >
                                        <option value="all">All Projects</option>
                                        {projects.map((p) => (
                                            <option key={p.id} value={p.id.toString()}>{p.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {filteredTasks.length === 0 ? (
                                <div className="p-12 text-center text-slate-500">
                                    <CheckCircle2 className="h-10 w-10 text-slate-700 mx-auto mb-3" />
                                    <p className="text-sm">No tasks match the active filters.</p>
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
                                                    href={`/client/tasks/${task.id}`}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-850"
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
                            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                <PlusCircle className="h-5 w-5 text-emerald-400" />
                                Create New Task
                            </h3>

                            {projects.length === 0 ? (
                                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/40 text-center text-xs text-slate-500">
                                    <p>You must register a project before you can create tasks.</p>
                                    <Link href="/client/projects" className="text-emerald-400 underline mt-2 block font-semibold">
                                        Register Project
                                    </Link>
                                </div>
                            ) : (
                                <form onSubmit={handleCreateTask} className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="project_id">
                                            Select Project
                                        </label>
                                        <select
                                            id="project_id"
                                            value={taskForm.data.project_id}
                                            onChange={(e) => taskForm.setData('project_id', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 px-3.5 text-xs text-white transition-colors focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                            required
                                        >
                                            <option value="">Choose a Project...</option>
                                            {projects.map((p) => (
                                                <option key={p.id} value={p.id}>{p.name}</option>
                                            ))}
                                        </select>
                                        {taskForm.errors.project_id && (
                                            <p className="text-xs text-rose-500 mt-1">{taskForm.errors.project_id}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="title">
                                            Task Title
                                        </label>
                                        <input
                                            id="title"
                                            type="text"
                                            value={taskForm.data.title}
                                            onChange={(e) => taskForm.setData('title', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 px-3.5 text-xs text-white placeholder-slate-600 transition-colors focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                            placeholder="Build UI mockup"
                                            required
                                        />
                                        {taskForm.errors.title && (
                                            <p className="text-xs text-rose-500 mt-1">{taskForm.errors.title}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="description">
                                            Description
                                        </label>
                                        <RichTextEditor
                                            value={taskForm.data.description}
                                            onChange={(val) => taskForm.setData('description', val)}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="due_date">
                                            Due Date
                                        </label>
                                        <input
                                            id="due_date"
                                            type="date"
                                            value={taskForm.data.due_date}
                                            onChange={(e) => taskForm.setData('due_date', e.target.value)}
                                            onClick={(e) => e.currentTarget.showPicker?.()}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 px-3.5 text-xs text-white transition-colors focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 [color-scheme:dark]"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={taskForm.processing}
                                        className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition-all duration-200 hover:bg-emerald-500 hover:shadow-emerald-500/30 disabled:opacity-50"
                                    >
                                        {taskForm.processing ? 'Creating...' : 'Create Task'}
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
                    <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 p-6 flex flex-col h-full shadow-2xl overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
                            <div className="flex items-center gap-2">
                                <Bell className="h-5 w-5 text-emerald-400" />
                                <h3 className="text-lg font-bold text-white">Workspace Alerts</h3>
                                {auth.client.unread_notifications_count > 0 && (
                                    <span className="bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                                        {auth.client.unread_notifications_count} New
                                    </span>
                                )}
                            </div>
                            <button 
                                onClick={() => setShowNotifications(false)} 
                                className="text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-350 hover:text-white px-3 py-1.5 rounded-lg transition-all"
                            >
                                Close
                            </button>
                        </div>

                        {auth.client.notifications.length > 0 && (
                            <div className="mb-4 flex justify-end">
                                <button 
                                    onClick={handleMarkAllRead}
                                    className="text-xs font-bold text-emerald-400 hover:text-emerald-350 flex items-center gap-1.5"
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
                                    className={`p-4 rounded-xl border transition-all duration-200 ${
                                        !n.read_at 
                                            ? 'bg-emerald-950/20 border-emerald-900/40 hover:border-emerald-800/60' 
                                            : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700/80'
                                    }`}
                                >
                                    <div className="flex justify-between items-start gap-2 mb-1.5">
                                        <h4 className="font-bold text-xs text-white leading-tight">{n.title}</h4>
                                        {!n.read_at && (
                                            <button 
                                                onClick={() => handleMarkRead(n.id)}
                                                className="text-[10px] font-semibold text-emerald-400 hover:text-white shrink-0"
                                                title="Mark read"
                                            >
                                                Mark read
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-slate-400 leading-relaxed mb-3">{n.message}</p>
                                    
                                    <div className="flex items-center justify-between">
                                        <span className="text-[9px] text-slate-500 font-mono">
                                            {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                        {n.task_id && (
                                            <button 
                                                onClick={() => handleNotificationClick(n.id, n.task_id)}
                                                className="text-[10px] font-bold text-emerald-400 hover:text-white flex items-center gap-1 cursor-pointer"
                                            >
                                                View Task <ArrowRight className="h-3 w-3" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {auth.client.notifications.length === 0 && (
                                <div className="text-center py-12 text-slate-500">
                                    <Bell className="h-8 w-8 text-slate-850 mx-auto mb-2" />
                                    <p className="text-xs">No notifications yet.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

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
                            <KeyRound className="h-5 w-5 text-emerald-400" />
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pl-9 pr-3 text-xs text-white transition-colors focus:border-emerald-500 focus:outline-none"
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pl-9 pr-3 text-xs text-white transition-colors focus:border-emerald-500 focus:outline-none"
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pl-9 pr-3 text-xs text-white transition-colors focus:border-emerald-500 focus:outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={changePasswordForm.processing}
                                className="w-full bg-emerald-600 hover:bg-emerald-500 py-2.5 rounded-xl text-xs font-bold text-white transition-all disabled:opacity-40"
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
