import { Head, Link, useForm, router } from '@inertiajs/react';
import CGLogo from '@/components/cg-logo';
import { 
    Users, 
    FolderKanban, 
    LogOut, 
    PlusCircle, 
    Mail, 
    Building, 
    Key, 
    CheckSquare,
    AlertCircle,
    Bell,
    Check,
    ArrowRight,
    Edit2,
    Trash2,
    RotateCcw,
    X,
    CheckCircle2,
    Clock,
    Search,
    ChevronDown, BarChart3 } from 'lucide-react';
import { FormEvent, useState, useEffect, useRef } from 'react';

interface Client {
    id: number;
    name: string;
    company_name: string;
}

interface Manager {
    id: number;
    name: string;
    email: string;
}

interface Project {
    id: number;
    name: string;
    description: string;
    status: 'active' | 'completed';
    client: Client;
    project_manager?: Manager | null;
    tasks_count: number;
    created_at: string;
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

interface ProjectsProps {
    projects: Project[];
    trashedProjects: Project[];
    clients: Client[];
    managers: Manager[];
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

export default function AdminProjects({ projects, trashedProjects, clients, managers, auth, flash }: ProjectsProps) {
    const [showNotifications, setShowNotifications] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [editingProject, setEditingProject] = useState<Project | null>(null);
    const [showTrashedModal, setShowTrashedModal] = useState(false);

    const [searchProjectName, setSearchProjectName] = useState('');
    const [selectedClientId, setSelectedClientId] = useState('all');
    const [clientSearchQuery, setClientSearchQuery] = useState('');
    const [isClientDropdownOpen, setIsClientDropdownOpen] = useState(false);
    
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsClientDropdownOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredProjects = projects.filter(p => {
        const matchesName = p.name.toLowerCase().includes(searchProjectName.toLowerCase());
        const matchesClient = selectedClientId === 'all' || p.client.id.toString() === selectedClientId;
        return matchesName && matchesClient;
    });

    const selectedClientObj = clients.find(c => c.id.toString() === selectedClientId);

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) return;
            router.reload({
                only: ['projects', 'trashedProjects', 'auth'],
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

    const { data, setData, post, processing, errors, reset } = useForm({
        client_id: '',
        project_manager_id: '',
        name: '',
        description: '',
    });

    const handleLogout = () => {
        setIsLoggingOut(true);
        router.post('/admin/logout');
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/projects', {
            onSuccess: () => {
                reset();
            }
        });
    };

    const editForm = useForm({
        client_id: '',
        project_manager_id: '',
        name: '',
        description: '',
        status: 'active',
    });

    useEffect(() => {
        if (editingProject) {
            editForm.setData({
                client_id: editingProject.client.id.toString(),
                project_manager_id: editingProject.project_manager ? editingProject.project_manager.id.toString() : '',
                name: editingProject.name,
                description: editingProject.description || '',
                status: editingProject.status,
            });
            editForm.clearErrors();
        }
    }, [editingProject]);

    const handleUpdateProject = (e: FormEvent) => {
        e.preventDefault();
        if (!editingProject) return;
        editForm.put(`/admin/projects/${editingProject.id}`, {
            onSuccess: () => {
                setEditingProject(null);
                editForm.reset();
            }
        });
    };

    const handleDeleteProject = (project: Project) => {
        if (confirm(`Are you sure you want to temporarily delete project "${project.name}"? Active tasks and assignments will be hidden, but saved in the database.`)) {
            router.delete(`/admin/projects/${project.id}`, {
                preserveScroll: true
            });
        }
    };

    const handleRestoreProject = (projectId: number) => {
        router.post(`/admin/projects/${projectId}/restore`, {}, {
            preserveScroll: true
        });
    };

    return (
        <>
            <Head title="Projects Registry" />
            <div className="min-h-screen bg-slate-955 bg-slate-955 bg-slate-950 font-sans text-slate-100 flex flex-col md:flex-row">
                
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
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition-all text-sm"
                            >
                                <CheckSquare className="h-5 w-5" />
                                Tasks Board
                            </Link>
                            <Link 
                                href="/admin/projects" 
                                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-violet-600/10 text-violet-400 border border-violet-500/20 font-semibold text-sm transition-all"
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
                            onClick={handleLogout}
                            className="flex w-full items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:bg-rose-955/20 hover:text-rose-400 border border-transparent hover:border-rose-900/30 transition-all text-sm font-medium"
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
                            <h2 className="text-3xl font-extrabold text-white tracking-tight">Projects</h2>
                            <p className="text-sm text-slate-400 mt-1">Manage active company projects and associate tasks.</p>
                        </div>

                        <button
                            onClick={() => setShowNotifications(true)}
                            className="inline-flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 h-[42px] w-[42px] text-slate-355 text-slate-300 hover:text-white relative transition-all shrink-0"
                        >
                            <Bell className="h-5 w-5" />
                            {auth.admin.unread_notifications_count > 0 && (
                                <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-extrabold h-5 min-w-5 px-1.5 flex items-center justify-center rounded-full shadow-lg shadow-rose-600/30">
                                    {auth.admin.unread_notifications_count}
                                </span>
                            )}
                        </button>
                    </div>

                    {flash.success && (
                        <div className="lg:col-span-3 flex items-center gap-3 bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 px-4 py-3 rounded-xl text-sm">
                            <CheckSquare className="h-5 w-5 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {/* Left 2 Columns: Project List */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6 backdrop-blur-xl">
                            
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-bold text-white">Active Projects</h3>
                                <button
                                    onClick={() => setShowTrashedModal(true)}
                                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-350 hover:text-white transition-all whitespace-nowrap"
                                >
                                    <Trash2 className="h-3.5 w-3.5 text-violet-400" />
                                    Deleted Projects ({trashedProjects.length})
                                </button>
                            </div>

                            {/* Filter Bar */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 p-4 rounded-2xl border border-slate-800/60 bg-slate-950/40">
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Search className="h-3.5 w-3.5" />
                                    </span>
                                    <input
                                        type="text"
                                        placeholder="Filter by Project Name..."
                                        value={searchProjectName}
                                        onChange={(e) => setSearchProjectName(e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                                    />
                                </div>
                                <div className="relative" ref={dropdownRef}>
                                    <button
                                        type="button"
                                        onClick={() => setIsClientDropdownOpen(!isClientDropdownOpen)}
                                        className="flex items-center justify-between w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2 px-3 text-xs text-white focus:border-violet-500 focus:outline-none text-left"
                                    >
                                        <span className="truncate">
                                            {selectedClientId === 'all' 
                                                ? 'All Clients' 
                                                : selectedClientObj 
                                                    ? `${selectedClientObj.name} (${selectedClientObj.company_name})` 
                                                    : 'All Clients'}
                                        </span>
                                        <ChevronDown className="h-3.5 w-3.5 text-slate-500 shrink-0 ml-1.5" />
                                    </button>
                                    
                                    {isClientDropdownOpen && (
                                        <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-850 border-slate-800 bg-slate-900/95 p-2 shadow-2xl z-20 backdrop-blur-md max-h-60 overflow-y-auto">
                                            <div className="relative mb-2">
                                                <span className="absolute inset-y-0 left-0 flex items-center pl-2 text-slate-500">
                                                    <Search className="h-3 w-3" />
                                                </span>
                                                <input
                                                    type="text"
                                                    placeholder="Search Client..."
                                                    value={clientSearchQuery}
                                                    onChange={(e) => setClientSearchQuery(e.target.value)}
                                                    className="block w-full rounded-lg border border-slate-850 border-slate-800 bg-slate-950/80 py-1.5 pl-7 pr-2.5 text-[11px] text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedClientId('all');
                                                        setIsClientDropdownOpen(false);
                                                        setClientSearchQuery('');
                                                    }}
                                                    className={`w-full text-left rounded-lg px-2 py-1.5 text-[11px] transition-all ${
                                                        selectedClientId === 'all' 
                                                            ? 'bg-violet-600/20 text-violet-400 font-semibold' 
                                                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                                    }`}
                                                >
                                                    All Clients
                                                </button>
                                                {clients
                                                    .filter(c => 
                                                        c.name.toLowerCase().includes(clientSearchQuery.toLowerCase()) || 
                                                        (c.company_name ?? "").toLowerCase().includes(clientSearchQuery.toLowerCase())
                                                    )
                                                    .map(c => (
                                                        <button
                                                            key={c.id}
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedClientId(c.id.toString());
                                                                setIsClientDropdownOpen(false);
                                                                setClientSearchQuery('');
                                                            }}
                                                            className={`w-full text-left rounded-lg px-2 py-1.5 text-[11px] transition-all truncate ${
                                                                selectedClientId === c.id.toString() 
                                                                    ? 'bg-violet-600/20 text-violet-400 font-semibold' 
                                                                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                                            }`}
                                                        >
                                                            {c.name} ({c.company_name})
                                                        </button>
                                                    ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {projects.length === 0 ? (
                                <div className="text-center py-12 text-slate-500">
                                    <FolderKanban className="h-10 w-10 text-slate-700 mx-auto mb-3" />
                                    <p className="text-sm">No projects created yet. Use the project form to register one.</p>
                                </div>
                            ) : filteredProjects.length === 0 ? (
                                <div className="text-center py-12 text-slate-500">
                                    <Search className="h-10 w-10 text-slate-700 mx-auto mb-3" />
                                    <p className="text-sm">No projects match the active filters.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {filteredProjects.map((project) => (
                                        <div key={project.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border border-slate-800/80 bg-slate-950/60 hover:border-slate-700 transition-all duration-200">
                                            <div className="space-y-1.5 max-w-[60%]">
                                                <div className="flex items-center gap-2.5">
                                                    <h4 className="font-bold text-white text-base leading-snug">{project.name}</h4>
                                                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                                                        project.status === 'completed'
                                                            ? 'bg-emerald-950/60 text-emerald-400 border-emerald-900'
                                                            : 'bg-indigo-950/60 text-indigo-455 text-indigo-400 border-indigo-900'
                                                    }`}>
                                                        {project.status}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-400 line-clamp-2">{project.description || 'No description provided.'}</p>
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                                                    <span className="flex items-center gap-1">
                                                        <Building className="h-3.5 w-3.5 text-indigo-500/70" />
                                                        Client: {project.client.name} ({project.client.company_name})
                                                    </span>
                                                    <span className="flex items-center gap-1">
                                                        <Users className="h-3.5 w-3.5 text-violet-500/70" />
                                                        Manager: {project.project_manager ? project.project_manager.name : 'Unassigned'}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex flex-row sm:flex-col items-end gap-3 self-start sm:self-center shrink-0">
                                                <div className="text-left sm:text-right mb-1">
                                                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Total Tasks</span>
                                                    <span className="text-sm font-bold text-white">{project.tasks_count} tasks</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => setEditingProject(project)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition-all"
                                                        title="Edit Project"
                                                    >
                                                        <Edit2 className="h-3 w-3 text-violet-400" />
                                                        Edit
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteProject(project)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-rose-955/30 hover:border-rose-900/55 hover:text-rose-400 text-xs font-semibold text-slate-400 transition-all"
                                                        title="Temporarily Delete"
                                                    >
                                                        <Trash2 className="h-3 w-3 text-rose-500" />
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Register Project Form */}
                    <div className="space-y-6">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/20 p-6 backdrop-blur-xl">
                            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                <PlusCircle className="h-5 w-5 text-violet-400" />
                                Register New Project
                            </h3>

                            {clients.length === 0 ? (
                                <p className="text-xs text-slate-500">No registered clients available. Register a client first.</p>
                            ) : (
                                <form onSubmit={submit} className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-405 text-slate-400 uppercase tracking-wider mb-2" htmlFor="client_id">
                                            Select Client
                                        </label>
                                        <select
                                            id="client_id"
                                            value={data.client_id}
                                            onChange={(e) => setData('client_id', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3 text-sm text-white focus:border-violet-500 focus:outline-none"
                                            required
                                        >
                                            <option value="">Choose Client...</option>
                                            {clients.map(c => (
                                                <option key={c.id} value={c.id.toString()}>{c.name} ({c.company_name})</option>
                                            ))}
                                        </select>
                                        {errors.client_id && <p className="text-xs text-rose-500 mt-1">{errors.client_id}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="project_manager_id">
                                            Assign Project Manager
                                        </label>
                                        <select
                                            id="project_manager_id"
                                            value={data.project_manager_id}
                                            onChange={(e) => setData('project_manager_id', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3 text-sm text-white focus:border-violet-500 focus:outline-none"
                                        >
                                            <option value="">No Manager Assigned</option>
                                            {managers.map(m => (
                                                <option key={m.id} value={m.id.toString()}>{m.name}</option>
                                            ))}
                                        </select>
                                        {errors.project_manager_id && <p className="text-xs text-rose-500 mt-1">{errors.project_manager_id}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="name">
                                            Project Name
                                        </label>
                                        <input
                                            id="name"
                                            type="text"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-955/50 bg-slate-950/50 py-2.5 px-3.5 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                            placeholder="API Gateway Design"
                                            required
                                        />
                                        {errors.name && <p className="text-xs text-rose-500 mt-1">{errors.name}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="description">
                                            Project Description
                                        </label>
                                        <textarea
                                            id="description"
                                            value={data.description}
                                            onChange={(e) => setData('description', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-955/50 bg-slate-950/50 py-2.5 px-3.5 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none h-24 resize-none"
                                            placeholder="Describe requirements..."
                                        />
                                        {errors.description && <p className="text-xs text-rose-500 mt-1">{errors.description}</p>}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex w-full items-center justify-center rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:bg-violet-500 disabled:opacity-50"
                                    >
                                        {processing ? 'Registering...' : 'Register Project'}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>

                </main>
            </div>

            {/* Notifications Drawer */}
            {showNotifications && (
                <div className="fixed inset-0 z-50 flex justify-end bg-slate-955/80 bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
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
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Project Modal */}
            {editingProject && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
                        <button 
                            onClick={() => {
                                setEditingProject(null);
                                editForm.reset();
                            }}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white"
                            title="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        
                        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                            <Edit2 className="h-5 w-5 text-violet-400" />
                            Edit Project Details
                        </h3>
                        <p className="text-xs text-slate-500 mb-6">Update attributes for project: {editingProject.name}.</p>

                        <form onSubmit={handleUpdateProject} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_client_id">
                                    Associate Client
                                </label>
                                <select
                                    id="edit_client_id"
                                    value={editForm.data.client_id}
                                    onChange={(e) => editForm.setData('client_id', e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    required
                                >
                                    {clients.map(c => (
                                        <option key={c.id} value={c.id.toString()}>{c.name} ({c.company_name})</option>
                                    ))}
                                </select>
                                {editForm.errors.client_id && <p className="text-xs text-rose-500 mt-1">{editForm.errors.client_id}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_project_manager_id">
                                    Assign Project Manager
                                </label>
                                <select
                                    id="edit_project_manager_id"
                                    value={editForm.data.project_manager_id}
                                    onChange={(e) => editForm.setData('project_manager_id', e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3 text-sm text-white focus:border-violet-500 focus:outline-none"
                                >
                                    <option value="">No Manager Assigned</option>
                                    {managers.map(m => (
                                        <option key={m.id} value={m.id.toString()}>{m.name}</option>
                                    ))}
                                </select>
                                {editForm.errors.project_manager_id && <p className="text-xs text-rose-500 mt-1">{editForm.errors.project_manager_id}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_name">
                                    Project Name
                                </label>
                                <input
                                    id="edit_name"
                                    type="text"
                                    value={editForm.data.name}
                                    onChange={(e) => editForm.setData('name', e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    required
                                />
                                {editForm.errors.name && <p className="text-xs text-rose-500 mt-1">{editForm.errors.name}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_description">
                                    Project Description
                                </label>
                                <textarea
                                    id="edit_description"
                                    value={editForm.data.description}
                                    onChange={(e) => editForm.setData('description', e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3.5 text-sm text-white focus:border-violet-500 focus:outline-none h-24 resize-none"
                                />
                                {editForm.errors.description && <p className="text-xs text-rose-500 mt-1">{editForm.errors.description}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-405 text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_status">
                                    Project Status
                                </label>
                                <select
                                    id="edit_status"
                                    value={editForm.data.status}
                                    onChange={(e) => editForm.setData('status', e.target.value as any)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    required
                                >
                                    <option value="active">Active</option>
                                    <option value="completed">Completed</option>
                                </select>
                                {editForm.errors.status && <p className="text-xs text-rose-500 mt-1">{editForm.errors.status}</p>}
                            </div>

                            <button
                                type="submit"
                                disabled={editForm.processing}
                                className="inline-flex w-full items-center justify-center rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:bg-violet-500 disabled:opacity-50"
                            >
                                {editForm.processing ? 'Saving...' : 'Save Changes'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Deleted Projects Modal */}
            {showTrashedModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative max-h-[85vh] flex flex-col">
                        <button 
                            onClick={() => setShowTrashedModal(false)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white"
                            title="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        
                        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                            <Trash2 className="h-5 w-5 text-violet-400" />
                            Temporarily Deleted Projects
                        </h3>
                        <p className="text-xs text-slate-500 mb-6">Restore projects to re-enable their assignments and lists.</p>

                        <div className="flex-1 overflow-y-auto min-h-[200px] max-h-[50vh] pr-1 space-y-3">
                            {trashedProjects.length === 0 ? (
                                <div className="text-center py-12 text-slate-500">
                                    <FolderKanban className="h-10 w-10 text-slate-700 mx-auto mb-3" />
                                    <p className="text-sm">No deleted projects found.</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-800/60">
                                    {trashedProjects.map((project) => (
                                        <div key={project.id} className="py-3.5 flex items-center justify-between gap-4 first:pt-0 last:pb-0">
                                            <div>
                                                <h4 className="font-bold text-white text-sm">{project.name}</h4>
                                                <p className="text-xs text-slate-400">{project.description || 'No description'}</p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-[10px] text-slate-500 font-semibold uppercase">Client: {project.client.name}</span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleRestoreProject(project.id)}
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
        </>
    );
}
