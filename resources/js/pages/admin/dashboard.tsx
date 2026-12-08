import { sanitizeHtml } from '@/lib/sanitize-html';
import { Head, Link, useForm, router } from '@inertiajs/react';
import CGLogo from '@/components/cg-logo';
import RichTextEditor from '@/components/rich-text-editor';
import { 
    Users, 
    FolderKanban, 
    CheckSquare, 
    LogOut, 
    ArrowRight,
    TrendingUp,
    Clock,
    Eye,
    CheckCircle2,
    PlusCircle,
    Calendar,
    LayoutGrid,
    ListFilter,
    Bell,
    Check,
    Lock,
    KeyRound,
    EyeOff,
    RefreshCw,
    Trash2,
    Edit2,
    RotateCcw,
    X, BarChart3 } from 'lucide-react';
import { FormEvent, useState, useEffect } from 'react';

interface Client {
    id: number;
    name: string;
    company_name: string;
}

interface Project {
    id: number;
    name: string;
    description: string;
    status: string;
    client: Client;
}

interface Task {
    id: number;
    title: string;
    description: string;
    status: 'todo' | 'in_progress' | 'review' | 'approved';
    due_date: string;
    project: Project;
    is_hidden: boolean;
}

interface AdminNotification {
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
    trashedTasks: Task[];
    clients: Client[];
    stats: {
        total_projects: number;
        total_clients: number;
        total_tasks: number;
        todo_tasks: number;
        in_progress_tasks: number;
        review_tasks: number;
        approved_tasks: number;
    };
    auth: {
        admin: {
            id: number;
            name: string;
            email: string;
            notifications: AdminNotification[];
            unread_notifications_count: number;
        };
    };
    flash: {
        success?: string;
        error?: string;
    };
}

export default function AdminDashboard({ projects, tasks, trashedTasks = [], clients, stats, auth, flash }: DashboardProps) {
    const [viewMode, setViewMode] = useState<'list' | 'board'>('board');
    const [showNotifications, setShowNotifications] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [showChangePassword, setShowChangePassword] = useState(false);
    const [selectedClient, setSelectedClient] = useState<string>('all');
    const [selectedProject, setSelectedProject] = useState<string>('all');
    const [activeDragCol, setActiveDragCol] = useState<string | null>(null);
    const [showHiddenModal, setShowHiddenModal] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [showTrashedTasksModal, setShowTrashedTasksModal] = useState(false);
    const [viewingDescription, setViewingDescription] = useState<string | null>(null);

    const changePasswordForm = useForm({
        current_password: '',
        new_password: '',
        new_password_confirmation: '',
    });

    const handleChangePasswordSubmit = (e: FormEvent) => {
        e.preventDefault();
        changePasswordForm.post('/admin/change-password', {
            onSuccess: () => {
                setShowChangePassword(false);
                changePasswordForm.reset();
            },
        });
    };

    const filteredTasks = tasks.filter(task => {
        const matchesClient = selectedClient === 'all' || task.project.client.id.toString() === selectedClient;
        const matchesProject = selectedProject === 'all' || task.project.id.toString() === selectedProject;
        return matchesClient && matchesProject && !task.is_hidden;
    });

    const hiddenTasks = tasks.filter(task => task.is_hidden);

    const handleHideTask = (taskId: number) => {
        router.post(`/admin/tasks/${taskId}/hide`, {}, {
            preserveScroll: true
        });
    };

    const handleRestoreTask = (taskId: number) => {
        router.post(`/admin/tasks/${taskId}/restore`, {}, {
            preserveScroll: true
        });
    };

    const editTaskForm = useForm({
        project_id: '',
        title: '',
        description: '',
        due_date: '',
    });

    useEffect(() => {
        if (editingTask) {
            editTaskForm.setData({
                project_id: editingTask.project?.id?.toString() || '',
                title: editingTask.title,
                description: editingTask.description || '',
                due_date: editingTask.due_date || '',
            });
            editTaskForm.clearErrors();
        }
    }, [editingTask]);

    const handleUpdateTaskSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!editingTask) return;
        editTaskForm.put(`/admin/tasks/${editingTask.id}`, {
            onSuccess: () => {
                setEditingTask(null);
                editTaskForm.reset();
            }
        });
    };

    const handleDeleteTask = (task: Task) => {
        if (confirm(`Are you sure you want to temporarily delete task "${task.title}"?`)) {
            router.delete(`/admin/tasks/${task.id}`, {
                preserveScroll: true
            });
        }
    };

    const handleRestoreDeletedTask = (taskId: number) => {
        router.post(`/admin/tasks/${taskId}/restore-deleted`, {}, {
            preserveScroll: true
        });
    };

    const handleTaskReorder = (draggedIdStr: string, newStatus: Task['status'], targetTaskId: number | null) => {
        const draggedId = parseInt(draggedIdStr, 10);
        if (isNaN(draggedId)) return;

        // Get all tasks currently in this column, filtering out the dragged task if it was already in this column
        const columnTasks = filteredTasks.filter(t => t.status === newStatus && t.id !== draggedId);

        // Find the index of the target task in the column
        let insertIndex = columnTasks.length;
        if (targetTaskId !== null) {
            const index = columnTasks.findIndex(t => t.id === targetTaskId);
            if (index !== -1) {
                insertIndex = index;
            }
        }

        // Insert the dragged task at the correct position
        const taskToInsert = tasks.find(t => t.id === draggedId);
        if (!taskToInsert) return;

        const updatedTasks = [...columnTasks];
        updatedTasks.splice(insertIndex, 0, { ...taskToInsert, status: newStatus });

        // Extract the ordered task IDs
        const taskIds = updatedTasks.map(t => t.id);

        router.post('/admin/tasks/reorder', {
            task_ids: taskIds,
            status: newStatus,
        }, {
            preserveScroll: true,
        });
    };

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) return;
            router.reload({
                only: ['tasks', 'trashedTasks', 'stats', 'auth'],
                // @ts-ignore
                preserveScroll: true,
            });
        }, 15000);

        return () => clearInterval(interval);
    }, [isLoggingOut]);

    const handleMarkRead = (id: number) => {
        router.post(`/admin/notifications/${id}/read`, {}, {
            preserveScroll: true,
        });
    };

    const handleNotificationClick = (notificationId: number, taskId?: number | null) => {
        setShowNotifications(false);
        router.post(`/admin/notifications/${notificationId}/read`, {}, {
            preserveScroll: true,
            onSuccess: () => {
                if (taskId) {
                    router.visit(`/admin/tasks/${taskId}`);
                }
            }
        });
    };

    const handleMarkAllRead = () => {
        router.post('/admin/notifications/read-all', {}, {
            preserveScroll: true,
        });
    };

    const projectForm = useForm({
        client_id: '',
        name: '',
        description: '',
    });

    const taskForm = useForm({
        project_id: '',
        title: '',
        description: '',
        due_date: '',
    });

    const handleLogout = () => {
        setIsLoggingOut(true);
        router.post('/admin/logout');
    };

    const handleCreateProject = (e: FormEvent) => {
        e.preventDefault();
        projectForm.post('/admin/projects', {
            onSuccess: () => projectForm.reset(),
        });
    };

    const handleCreateTask = (e: FormEvent) => {
        e.preventDefault();
        taskForm.post('/admin/tasks', {
            onSuccess: () => taskForm.reset(),
        });
    };

    const getStatusColor = (status: Task['status']) => {
        switch (status) {
            case 'todo': return 'bg-slate-800 text-slate-350 border-slate-700';
            case 'in_progress': return 'bg-indigo-950 text-indigo-300 border-indigo-900';
            case 'review': return 'bg-amber-950 text-amber-300 border-amber-900';
            case 'approved': return 'bg-emerald-950 text-emerald-300 border-emerald-900';
        }
    };

    const formatStatusText = (status: string) => {
        return status.replace('_', ' ').toUpperCase();
    };

    // Columns config for board view
    const columns: { id: Task['status']; title: string; color: string }[] = [
        { id: 'todo', title: 'To Do', color: 'border-t-slate-500' },
        { id: 'in_progress', title: 'In Progress', color: 'border-t-indigo-500' },
        { id: 'review', title: 'Under Review', color: 'border-t-amber-500' },
        { id: 'approved', title: 'Approved', color: 'border-t-emerald-500' },
    ];

    return (
        <>
            <Head title="Admin Dashboard" />
            <div className="min-h-screen bg-slate-950 font-sans text-slate-100 flex flex-col md:flex-row">
                
                {/* Left Sidebar */}
                <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/40 backdrop-blur-xl p-6 flex flex-col justify-between shrink-0">
                    <div className="space-y-8">
                        <div className="flex items-center gap-3">
                            <CGLogo size={40} className="rounded-xl shadow-lg shadow-violet-500/25" />
                            <div>
                                <h1 className="font-bold text-white leading-tight">Admin Portal</h1>
                                <span className="text-xs text-indigo-400 font-medium">CG Task Flow</span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <Link 
                                href="/admin/dashboard" 
                                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-violet-600/10 text-violet-400 border border-violet-500/20 font-semibold text-sm transition-all"
                            >
                                <CheckSquare className="h-5 w-5" />
                                Tasks Board
                            </Link>
                            <Link 
                                href="/admin/projects" 
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition-all text-sm"
                            >
                                <FolderKanban className="h-5 w-5" />
                                Projects
                            </Link>
                            <Link 
                                href="/admin/clients" 
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition-all text-sm"
                            >
                                <Users className="h-5 w-5" />
                                Clients Registry
                            </Link>
                            <Link
                                href="/admin/staff"
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition-all text-sm"
                            >
                                <Users className="h-5 w-5" />
                                Team Staff
                            </Link>
                            <Link
                                href="/admin/reports"
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition-all text-sm"
                            >
                                <BarChart3 className="h-5 w-5" />
                                Reports
                            </Link>
                        </nav>
                    </div>

                    <div className="pt-6 border-t border-slate-800 mt-8 md:mt-0">
                        <div className="flex items-center gap-3 mb-4 px-2">
                            <div className="h-8 w-8 rounded-lg bg-slate-800 flex items-center justify-center font-bold text-slate-350">
                                {auth.admin.name.charAt(0)}
                            </div>
                            <div className="truncate">
                                <p className="text-xs font-semibold text-white truncate">{auth.admin.name}</p>
                                <p className="text-[10px] text-slate-500 truncate">{auth.admin.email}</p>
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
                    
                    {/* Top Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-3xl font-extrabold text-white tracking-tight">Executive Dashboard</h2>
                            <p className="text-sm text-slate-400 mt-1">Status reviews, milestone tracking, and task reports.</p>
                        </div>
                        
                        <div className="flex gap-2">
                            <button
                                onClick={() => setViewMode(viewMode === 'list' ? 'board' : 'list')}
                                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-300"
                            >
                                {viewMode === 'list' ? <LayoutGrid className="h-4 w-4" /> : <ListFilter className="h-4 w-4" />}
                                {viewMode === 'list' ? 'Board View' : 'List View'}
                            </button>

                            <Link
                                href="/admin/clients"
                                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
                            >
                                <Users className="h-4 w-4" />
                                Register Client
                            </Link>

                            <button
                                onClick={() => setShowNotifications(true)}
                                className="inline-flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 h-[42px] w-[42px] text-slate-350 hover:text-white relative transition-all"
                            >
                                <Bell className="h-5 w-5" />
                                {auth.admin.unread_notifications_count > 0 && (
                                    <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-extrabold h-5 min-w-5 px-1.5 flex items-center justify-center rounded-full shadow-lg shadow-rose-600/30">
                                        {auth.admin.unread_notifications_count}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>

                    {flash.success && (
                        <div className="flex items-center gap-3 bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 px-4 py-3 rounded-xl text-sm">
                            <CheckSquare className="h-5 w-5 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {/* Stats Counter Grid */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5 backdrop-blur-xl">
                            <div className="flex justify-between items-start text-slate-500 mb-2">
                                <span className="text-xs uppercase tracking-wider font-semibold">Active Clients</span>
                                <Users className="h-5 w-5 text-indigo-400" />
                            </div>
                            <h3 className="text-2xl font-bold text-white">{stats.total_clients}</h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5 backdrop-blur-xl">
                            <div className="flex justify-between items-start text-slate-500 mb-2">
                                <span className="text-xs uppercase tracking-wider font-semibold">Total Projects</span>
                                <FolderKanban className="h-5 w-5 text-sky-400" />
                            </div>
                            <h3 className="text-2xl font-bold text-white">{stats.total_projects}</h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5 backdrop-blur-xl">
                            <div className="flex justify-between items-start text-slate-500 mb-2">
                                <span className="text-xs uppercase tracking-wider font-semibold">Under Review</span>
                                <Clock className="h-5 w-5 text-amber-400" />
                            </div>
                            <h3 className="text-2xl font-bold text-amber-400">{stats.review_tasks} <span className="text-xs text-slate-500">pending</span></h3>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-5 backdrop-blur-xl">
                            <div className="flex justify-between items-start text-slate-500 mb-2">
                                <span className="text-xs uppercase tracking-wider font-semibold">Completed</span>
                                <CheckSquare className="h-5 w-5 text-emerald-400" />
                            </div>
                            <h3 className="text-2xl font-bold text-emerald-400">{stats.approved_tasks} <span className="text-xs text-slate-500">approved</span></h3>
                        </div>
                    </div>

                    {/* Filters Bar */}
                    <div className="flex flex-col sm:flex-row gap-4 items-center justify-between p-4 rounded-2xl border border-slate-800 bg-slate-900/30 backdrop-blur-xl">
                        <div className="flex items-center gap-2">
                            <ListFilter className="h-4 w-4 text-violet-400" />
                            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Filter Workspace:</span>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                            <div className="min-w-[200px]">
                                <select
                                    value={selectedClient}
                                    onChange={(e) => {
                                        setSelectedClient(e.target.value);
                                        setSelectedProject('all');
                                    }}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2 px-3 text-xs text-white focus:border-violet-500 focus:outline-none"
                                >
                                    <option value="all">All Clients</option>
                                    {clients.map(c => (
                                        <option key={c.id} value={c.id.toString()}>{c.name} ({c.company_name})</option>
                                    ))}
                                </select>
                            </div>
                            <div className="min-w-[200px]">
                                <select
                                    value={selectedProject}
                                    onChange={(e) => setSelectedProject(e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-955/80 bg-slate-950/80 py-2 px-3 text-xs text-white focus:border-violet-500 focus:outline-none"
                                >
                                    <option value="all">All Projects</option>
                                    {projects
                                        .filter(p => selectedClient === 'all' || p.client.id.toString() === selectedClient)
                                        .map(p => (
                                            <option key={p.id} value={p.id.toString()}>{p.name}</option>
                                        ))}
                                </select>
                            </div>
                            <button
                                onClick={() => setShowHiddenModal(true)}
                                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-355 text-slate-300 hover:text-white transition-all whitespace-nowrap"
                            >
                                <EyeOff className="h-3.5 w-3.5 text-violet-400" />
                                Hidden Tasks ({hiddenTasks.length})
                            </button>
                            <button
                                onClick={() => setShowTrashedTasksModal(true)}
                                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white transition-all whitespace-nowrap"
                            >
                                <Trash2 className="h-3.5 w-3.5 text-violet-400" />
                                Deleted Tasks ({trashedTasks.length})
                            </button>
                        </div>
                    </div>

                    {/* Tasks Tracker Area (Full Width) */}
                    <div className="space-y-6">
                        
                        {/* Board View / Kanban Columns */}
                        {viewMode === 'board' ? (
                            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
                                {columns.map((col) => {
                                    const colTasks = filteredTasks.filter(t => t.status === col.id);
                                    return (
                                        <div 
                                            key={col.id} 
                                            className={`rounded-2xl border p-4 h-[650px] flex flex-col transition-all duration-200 ${
                                                activeDragCol === col.id 
                                                    ? 'border-violet-500 bg-violet-600/5 ring-1 ring-violet-500/20 shadow-lg shadow-violet-500/5' 
                                                    : 'border-slate-800 bg-slate-900/10'
                                            }`}
                                            onDragOver={(e) => {
                                                e.preventDefault();
                                                if (e.dataTransfer) {
                                                    e.dataTransfer.dropEffect = 'move';
                                                }
                                                if (activeDragCol !== col.id) {
                                                    setActiveDragCol(col.id);
                                                }
                                            }}
                                            onDragLeave={() => {
                                                setActiveDragCol(null);
                                            }}
                                            onDrop={(e) => {
                                                e.preventDefault();
                                                setActiveDragCol(null);
                                                const taskId = e.dataTransfer.getData('text/plain');
                                                if (taskId) {
                                                    handleTaskReorder(taskId, col.id, null);
                                                }
                                            }}
                                        >
                                            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-850 shrink-0">
                                                <span className="text-xs font-bold text-slate-350">{col.title}</span>
                                                <span className="text-[10px] font-bold bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-400">
                                                    {colTasks.length}
                                                </span>
                                            </div>

                                            <div className="flex-1 overflow-y-auto space-y-3 pr-1.5 scrollbar-thin scrollbar-thumb-slate-800/80 scrollbar-track-transparent">
                                                {colTasks.map(task => (
                                                    <div 
                                                        key={task.id} 
                                                        className={`rounded-xl border-t-2 border border-slate-800/80 bg-slate-955 bg-slate-950 p-4 hover:border-slate-700 transition-all cursor-grab active:cursor-grabbing ${col.color}`}
                                                        draggable={true}
                                                        onDragStart={(e) => {
                                                            e.dataTransfer.setData('text/plain', task.id.toString());
                                                            e.dataTransfer.effectAllowed = 'move';
                                                        }}
                                                        onDragEnd={() => {
                                                            setActiveDragCol(null);
                                                        }}
                                                        onDragOver={(e) => {
                                                            e.preventDefault();
                                                            e.stopPropagation();
                                                        }}
                                                        onDrop={(e) => {
                                                            e.preventDefault();
                                                            e.stopPropagation();
                                                            setActiveDragCol(null);
                                                            const draggedId = e.dataTransfer.getData('text/plain');
                                                            if (draggedId) {
                                                                handleTaskReorder(draggedId, col.id, task.id);
                                                            }
                                                        }}
                                                    >
                                                        <h4 className="font-bold text-white text-xs line-clamp-1">{task.title}</h4>
                                                         {task.description && (
                                                             <div className="mt-1">
                                                                 <p className="text-[10px] text-slate-500 line-clamp-2">
                                                                     {task.description.replace(/<[^>]*>/g, '')}
                                                                 </p>
                                                                 {task.description.replace(/<[^>]*>/g, '').length > 60 && (
                                                                     <button
                                                                         type="button"
                                                                         onMouseDown={(e) => e.stopPropagation()}
                                                                         onClick={(e) => {
                                                                             e.preventDefault();
                                                                             e.stopPropagation();
                                                                             setViewingDescription(task.description);
                                                                         }}
                                                                         className="text-[9px] text-violet-400 hover:text-violet-300 font-bold mt-1.5 inline-block hover:underline"
                                                                     >
                                                                         Read More
                                                                     </button>
                                                                 )}
                                                             </div>
                                                         )}
                                                        
                                                        <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-900">
                                                            <span className="text-[9px] font-semibold text-indigo-400 truncate max-w-[80px]">
                                                                {task.project?.name || 'No Project'}
                                                            </span>
                                                            <div className="flex items-center gap-1.5">
                                                                <button
                                                                    onMouseDown={(e) => e.stopPropagation()}
                                                                    onClick={(e) => {
                                                                        e.preventDefault();
                                                                        e.stopPropagation();
                                                                        setEditingTask(task);
                                                                    }}
                                                                    className="text-[9px] text-slate-400 hover:text-white font-bold transition-all"
                                                                    title="Edit Task"
                                                                >
                                                                    <Edit2 className="h-2.5 w-2.5" />
                                                                </button>
                                                                <button
                                                                    onMouseDown={(e) => e.stopPropagation()}
                                                                    onClick={(e) => {
                                                                        e.preventDefault();
                                                                        e.stopPropagation();
                                                                        handleDeleteTask(task);
                                                                    }}
                                                                    className="text-[9px] text-slate-400 hover:text-rose-400 font-bold transition-all"
                                                                    title="Delete Task"
                                                                >
                                                                    <Trash2 className="h-2.5 w-2.5" />
                                                                </button>
                                                                {task.status === 'approved' && (
                                                                    <button
                                                                        onMouseDown={(e) => e.stopPropagation()}
                                                                        onClick={(e) => {
                                                                            e.preventDefault();
                                                                            e.stopPropagation();
                                                                            handleHideTask(task.id);
                                                                        }}
                                                                        className="text-[9px] text-slate-450 text-slate-400 hover:text-rose-400 flex items-center gap-0.5 font-bold transition-all"
                                                                        title="Hide from board"
                                                                    >
                                                                        <EyeOff className="h-2.5 w-2.5" />
                                                                        Hide
                                                                    </button>
                                                                )}
                                                                <Link 
                                                                    onMouseDown={(e) => e.stopPropagation()}
                                                                    onClick={(e) => e.stopPropagation()}
                                                                    href={`/admin/tasks/${task.id}`}
                                                                    className="text-[9px] text-slate-300 hover:text-white flex items-center gap-1 font-bold"
                                                                >
                                                                    Open
                                                                    <ArrowRight className="h-2.5 w-2.5" />
                                                                </Link>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                                {colTasks.length === 0 && (
                                                    <p className="text-[10px] text-slate-600 text-center py-8">Empty</p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            /* List View Table */
                            <div className="rounded-3xl border border-slate-800 bg-slate-955 bg-slate-950 overflow-hidden">
                                <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/20">
                                    <div>
                                        <h3 className="text-lg font-bold text-white">Central Task Tracker</h3>
                                        <p className="text-xs text-slate-500 mt-0.5">Track and oversee tasks across all registered clients.</p>
                                    </div>
                                </div>

                                {filteredTasks.length === 0 ? (
                                    <div className="p-12 text-center text-slate-500">
                                        <CheckCircle2 className="h-10 w-10 text-slate-700 mx-auto mb-3" />
                                        <p className="text-sm">No tasks match the active filters.</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase bg-slate-900/40">
                                                    <th className="py-4 px-6">Task Info</th>
                                                    <th className="py-4 px-6">Client / Company</th>
                                                    <th className="py-4 px-6">Project</th>
                                                    <th className="py-4 px-6">Status</th>
                                                    <th className="py-4 px-6 text-right">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-800/60">
                                                {filteredTasks.map((task) => (
                                                    <tr key={task.id} className="hover:bg-slate-900/20 transition-colors">
                                                        <td className="py-4 px-6">
                                                            <p className="font-bold text-white text-sm">{task.title}</p>
                                                            {task.due_date && (
                                                                <span className="text-[10px] font-mono text-slate-500">Due: {task.due_date}</span>
                                                            )}
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <p className="text-xs font-semibold text-slate-350">{task.project?.client?.name || 'No Client'}</p>
                                                            <p className="text-[10px] text-slate-500">{task.project?.client?.company_name || 'No Company'}</p>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <span className="text-xs bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-400 font-medium">
                                                                {task.project?.name || 'No Project'}
                                                            </span>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <span className={`text-[10px] font-bold border rounded-full px-2.5 py-0.5 ${getStatusColor(task.status)}`}>
                                                                {formatStatusText(task.status)}
                                                            </span>
                                                        </td>
                                                        <td className="py-4 px-6 text-right">
                                                            <div className="inline-flex items-center gap-2">
                                                                <button
                                                                    onClick={() => setEditingTask(task)}
                                                                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
                                                                    title="Edit Task"
                                                                >
                                                                    <Edit2 className="h-3.5 w-3.5" />
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDeleteTask(task)}
                                                                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-xs text-rose-500 hover:bg-rose-950/20 hover:text-rose-400 transition-all"
                                                                    title="Delete Task"
                                                                >
                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                    Delete
                                                                </button>
                                                                {task.status === 'approved' && (
                                                                    <button
                                                                        onClick={() => handleHideTask(task.id)}
                                                                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-xs text-slate-400 hover:text-rose-450 hover:text-rose-400 hover:bg-slate-850 hover:bg-slate-800 transition-all"
                                                                        title="Hide Task"
                                                                    >
                                                                        <EyeOff className="h-3.5 w-3.5" />
                                                                        Hide
                                                                    </button>
                                                                )}
                                                                <Link
                                                                    href={`/admin/tasks/${task.id}`}
                                                                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-355 text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
                                                                >
                                                                    <Eye className="h-3.5 w-3.5" />
                                                                    Review
                                                                    <ArrowRight className="h-3 w-3" />
                                                                </Link>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Creation Section (Below Board View) */}
                    <div className="grid md:grid-cols-2 gap-6 pt-8 border-t border-slate-900">
                        
                        {/* Create Project Panel */}
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/20 p-6 backdrop-blur-xl">
                            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                                <PlusCircle className="h-5 w-5 text-indigo-400" />
                                Create Project for Client
                            </h3>

                            {clients.length === 0 ? (
                                <p className="text-xs text-slate-500">No registered clients available. Register a client first.</p>
                            ) : (
                                <form onSubmit={handleCreateProject} className="space-y-4">
                                    <div>
                                        <label className="block text-[10px] font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Select Client</label>
                                        <select
                                            value={projectForm.data.client_id}
                                            onChange={(e) => projectForm.setData('client_id', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/60 py-2 px-3 text-xs text-white focus:border-violet-500 focus:outline-none"
                                            required
                                        >
                                            <option value="">Choose Client...</option>
                                            {clients.map(c => (
                                                <option key={c.id} value={c.id}>{c.name} ({c.company_name})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Project Name</label>
                                        <input
                                            type="text"
                                            value={projectForm.data.name}
                                            onChange={(e) => projectForm.setData('name', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/60 py-2 px-3 text-xs text-white focus:border-violet-500 focus:outline-none"
                                            placeholder="API Redesign"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Description</label>
                                        <textarea
                                            value={projectForm.data.description}
                                            onChange={(e) => projectForm.setData('description', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2 px-3 text-xs text-white focus:border-violet-500 focus:outline-none h-16 resize-none"
                                            placeholder="Details..."
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={projectForm.processing}
                                        className="w-full bg-indigo-600 hover:bg-indigo-500 py-2 rounded-xl text-xs font-bold text-white transition-all disabled:opacity-40"
                                    >
                                        {projectForm.processing ? 'Creating...' : 'Register Project'}
                                    </button>
                                </form>
                            )}
                        </div>

                        {/* Create Task Panel */}
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/20 p-6 backdrop-blur-xl">
                            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                                <PlusCircle className="h-5 w-5 text-indigo-400" />
                                Add Task to Project
                            </h3>

                            {projects.length === 0 ? (
                                <p className="text-xs text-slate-500">Create a project first to assign tasks.</p>
                            ) : (
                                <form onSubmit={handleCreateTask} className="space-y-4">
                                    <div>
                                        <label className="block text-[10px] font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Select Project</label>
                                        <select
                                            value={taskForm.data.project_id}
                                            onChange={(e) => taskForm.setData('project_id', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/60 py-2 px-3 text-xs text-white focus:border-violet-500 focus:outline-none"
                                            required
                                        >
                                            <option value="">Choose Project...</option>
                                            {projects.map(p => (
                                                <option key={p.id} value={p.id}>{p.name} ({p.client.name})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Task Title</label>
                                        <input
                                            type="text"
                                            value={taskForm.data.title}
                                            onChange={(e) => taskForm.setData('title', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/60 py-2 px-3 text-xs text-white focus:border-violet-500 focus:outline-none"
                                            placeholder="Design dashboard"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Description</label>
                                        <RichTextEditor
                                            value={taskForm.data.description}
                                            onChange={(val) => taskForm.setData('description', val)}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Due Date</label>
                                        <input
                                            type="date"
                                            value={taskForm.data.due_date}
                                            onChange={(e) => taskForm.setData('due_date', e.target.value)}
                                            onClick={(e) => e.currentTarget.showPicker?.()}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2 px-3 text-xs text-white focus:border-violet-500 focus:outline-none [color-scheme:dark]"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={taskForm.processing}
                                        className="w-full bg-violet-600 hover:bg-violet-500 py-2 rounded-xl text-xs font-bold text-white transition-all disabled:opacity-40"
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
                                <Bell className="h-5 w-5 text-violet-400" />
                                <h3 className="text-lg font-bold text-white">Activity Alerts</h3>
                                {auth.admin.unread_notifications_count > 0 && (
                                    <span className="bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                                        {auth.admin.unread_notifications_count} New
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

                        {auth.admin.notifications.length > 0 && (
                            <div className="mb-4 flex justify-end">
                                <button 
                                    onClick={handleMarkAllRead}
                                    className="text-xs font-bold text-violet-400 hover:text-violet-300 flex items-center gap-1.5"
                                >
                                    <Check className="h-4 w-4" />
                                    Mark all as read
                                </button>
                            </div>
                        )}

                        <div className="flex-1 space-y-4 overflow-y-auto pr-1">
                            {auth.admin.notifications.map((n) => (
                                <div 
                                    key={n.id} 
                                    className={`p-4 rounded-xl border transition-all duration-200 ${
                                        !n.read_at 
                                            ? 'bg-violet-950/20 border-violet-900/40 hover:border-violet-800/60' 
                                            : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700/80'
                                    }`}
                                >
                                    <div className="flex justify-between items-start gap-2 mb-1.5">
                                        <h4 className="font-bold text-xs text-white leading-tight">{n.title}</h4>
                                        {!n.read_at && (
                                            <button 
                                                onClick={() => handleMarkRead(n.id)}
                                                className="text-[10px] font-semibold text-violet-400 hover:text-white shrink-0"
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
                                                className="text-[10px] font-bold text-violet-400 hover:text-white flex items-center gap-1 cursor-pointer"
                                            >
                                                View Task <ArrowRight className="h-3 w-3" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {auth.admin.notifications.length === 0 && (
                                <div className="text-center py-12 text-slate-500">
                                    <Bell className="h-8 w-8 text-slate-850 mx-auto mb-2" />
                                    <p className="text-xs">No notifications yet.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
            {showChangePassword && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-955/80 bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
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
                            <KeyRound className="h-5 w-5 text-violet-400" />
                            Change Password
                        </h3>
                        <p className="text-xs text-slate-500 mb-6">Update your account credentials. Minimum 8 characters required.</p>

                        <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
                            {Object.keys(changePasswordForm.errors).length > 0 && (
                                <div className="p-3 rounded-xl border border-rose-900/50 bg-rose-955/20 bg-rose-950/20 text-[11px] text-rose-400">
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-955/80 bg-slate-950/80 py-2.5 pl-9 pr-3 text-xs text-white transition-colors focus:border-violet-500 focus:outline-none"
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-955/80 bg-slate-950/80 py-2.5 pl-9 pr-3 text-xs text-white transition-colors focus:border-violet-500 focus:outline-none"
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
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-955/80 bg-slate-950/80 py-2.5 pl-9 pr-3 text-xs text-white transition-colors focus:border-violet-500 focus:outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={changePasswordForm.processing}
                                className="w-full bg-violet-600 hover:bg-violet-500 py-2.5 rounded-xl text-xs font-bold text-white transition-all disabled:opacity-40 mt-2"
                            >
                                {changePasswordForm.processing ? 'Updating...' : 'Update Password'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {showHiddenModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative max-h-[85vh] flex flex-col">
                        <button 
                            onClick={() => setShowHiddenModal(false)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white"
                            title="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        
                        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                            <EyeOff className="h-5 w-5 text-violet-400" />
                            Hidden Approved Tasks
                        </h3>
                        <p className="text-xs text-slate-500 mb-6">These tasks have been approved and hidden from the dashboard view.</p>

                        <div className="flex-1 overflow-y-auto min-h-[200px] max-h-[50vh] pr-1 space-y-3">
                            {hiddenTasks.length === 0 ? (
                                <div className="text-center py-12 text-slate-500">
                                    <CheckSquare className="h-10 w-10 text-slate-755 text-slate-700 mx-auto mb-3" />
                                    <p className="text-sm">No hidden tasks found.</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-800/60">
                                    {hiddenTasks.map((task) => (
                                        <div key={task.id} className="py-3 flex items-center justify-between gap-4 first:pt-0 last:pb-0">
                                            <div>
                                                <h4 className="font-bold text-white text-sm">{task.title}</h4>
                                                <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{task.description ? task.description.replace(/<[^>]*>/g, '') : ''}</p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-[10px] text-slate-400 font-semibold">{task.project?.client?.name || 'No Client'}</span>
                                                    <span className="text-[10px] text-slate-600">•</span>
                                                    <span className="text-[10px] text-indigo-400 font-semibold">{task.project?.name || 'No Project'}</span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleRestoreTask(task.id)}
                                                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600/10 hover:bg-violet-600 text-violet-400 hover:text-white border border-violet-500/20 px-3.5 py-2 text-xs font-semibold transition-all shrink-0"
                                            >
                                                <RefreshCw className="h-3.5 w-3.5" />
                                                Restore
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Task Modal */}
            {editingTask && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative max-h-[90vh] flex flex-col">
                        <button 
                            onClick={() => {
                                setEditingTask(null);
                                editTaskForm.reset();
                            }}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white"
                            title="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        
                        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2 shrink-0">
                            <Edit2 className="h-5 w-5 text-violet-400" />
                            Edit Task Details
                        </h3>
                        <p className="text-xs text-slate-500 mb-6 shrink-0">Update requirements and attributes for this task.</p>

                        <form onSubmit={handleUpdateTaskSubmit} className="space-y-4 flex-1 overflow-y-auto pr-1">
                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_task_project">
                                    Project
                                </label>
                                <select
                                    id="edit_task_project"
                                    value={editTaskForm.data.project_id}
                                    onChange={(e) => editTaskForm.setData('project_id', e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-955/50 bg-slate-950/50 py-2.5 px-3 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    required
                                >
                                    <option value="">Choose Project...</option>
                                    {projects.map(p => (
                                        <option key={p.id} value={p.id.toString()}>{p.name} ({p.client?.name || 'Unknown Client'})</option>
                                    ))}
                                </select>
                                {editTaskForm.errors.project_id && <p className="text-xs text-rose-500 mt-1">{editTaskForm.errors.project_id}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_task_title">
                                    Task Title
                                </label>
                                <input
                                    id="edit_task_title"
                                    type="text"
                                    value={editTaskForm.data.title}
                                    onChange={(e) => editTaskForm.setData('title', e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-955/50 bg-slate-950/50 py-2.5 px-3.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    placeholder="Task Title"
                                    required
                                />
                                {editTaskForm.errors.title && <p className="text-xs text-rose-500 mt-1">{editTaskForm.errors.title}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_task_description">
                                    Description
                                </label>
                                <RichTextEditor
                                    value={editTaskForm.data.description || ''}
                                    onChange={(val) => editTaskForm.setData('description', val)}
                                />
                                {editTaskForm.errors.description && <p className="text-xs text-rose-500 mt-1">{editTaskForm.errors.description}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_task_due_date">
                                    Due Date
                                </label>
                                <input
                                    id="edit_task_due_date"
                                    type="date"
                                    value={editTaskForm.data.due_date}
                                    onChange={(e) => editTaskForm.setData('due_date', e.target.value)}
                                    onClick={(e) => e.currentTarget.showPicker?.()}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-955/55 bg-slate-950/55 py-2.5 px-3.5 text-sm text-white focus:border-violet-500 focus:outline-none [color-scheme:dark]"
                                />
                                {editTaskForm.errors.due_date && <p className="text-xs text-rose-500 mt-1">{editTaskForm.errors.due_date}</p>}
                            </div>

                            <button
                                type="submit"
                                disabled={editTaskForm.processing}
                                className="inline-flex w-full items-center justify-center rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:bg-violet-500 disabled:opacity-50"
                            >
                                {editTaskForm.processing ? 'Saving...' : 'Save Changes'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Deleted Tasks Modal */}
            {showTrashedTasksModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative max-h-[85vh] flex flex-col">
                        <button 
                            onClick={() => setShowTrashedTasksModal(false)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white"
                            title="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        
                        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                            <Trash2 className="h-5 w-5 text-violet-400" />
                            Temporarily Deleted Tasks
                        </h3>
                        <p className="text-xs text-slate-500 mb-6">Restore tasks to re-enable them in their respective columns.</p>

                        <div className="flex-1 overflow-y-auto min-h-[200px] max-h-[50vh] pr-1 space-y-3">
                            {trashedTasks.length === 0 ? (
                                <div className="text-center py-12 text-slate-500">
                                    <CheckSquare className="h-10 w-10 text-slate-755 text-slate-700 mx-auto mb-3" />
                                    <p className="text-sm">No deleted tasks found.</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-800/60">
                                    {trashedTasks.map((task) => (
                                        <div key={task.id} className="py-3.5 flex items-center justify-between gap-4 first:pt-0 last:pb-0">
                                            <div>
                                                <h4 className="font-bold text-white text-sm">{task.title}</h4>
                                                <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{task.description ? task.description.replace(/<[^>]*>/g, '') : ''}</p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-[10px] text-slate-400 font-semibold">{task.project?.client?.name || 'No Client'}</span>
                                                    <span className="text-[10px] text-slate-600">•</span>
                                                    <span className="text-[10px] text-indigo-400 font-semibold">{task.project?.name || 'No Project'}</span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleRestoreDeletedTask(task.id)}
                                                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600/10 hover:bg-violet-600 text-violet-400 hover:text-white border border-violet-500/20 px-3.5 py-2 text-xs font-semibold transition-all shrink-0"
                                            >
                                                <RotateCcw className="h-3.5 w-3.5" />
                                                Restore
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
            {/* View Description Modal */}
            {viewingDescription !== null && (
                <div 
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md transition-all duration-300"
                    onClick={() => setViewingDescription(null)}
                >
                    <div 
                        className="w-full max-w-2xl rounded-3xl border border-slate-850 bg-slate-900/95 p-6 shadow-2xl relative backdrop-blur-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
                            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Task Description</h3>
                            <button
                                onClick={() => setViewingDescription(null)}
                                className="p-1.5 rounded-xl text-slate-450 text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 transition-all"
                                title="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <div className="max-h-[60vh] overflow-y-auto pr-1.5 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                            <div 
                                className="prose prose-invert prose-xs text-xs text-slate-300 max-w-none leading-relaxed"
                                dangerouslySetInnerHTML={{ __html: sanitizeHtml(viewingDescription) }}
                            />
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
