import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    Users,
    FolderKanban,
    LogOut,
    PlusCircle,
    Building,
    CheckSquare,
    Bell,
    Check,
    ArrowRight,
    Edit2,
    Trash2,
    RotateCcw,
    X,
    Search,
    ChevronDown,
    BarChart3,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState, useEffect, useRef } from 'react';
import CGLogo from '@/components/cg-logo';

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

export default function AdminProjects({
    projects,
    trashedProjects,
    clients,
    managers,
    auth,
    flash,
}: ProjectsProps) {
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
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsClientDropdownOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);

        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredProjects = projects.filter((p) => {
        const matchesName = p.name
            .toLowerCase()
            .includes(searchProjectName.toLowerCase());
        const matchesClient =
            selectedClientId === 'all' ||
            p.client.id.toString() === selectedClientId;

        return matchesName && matchesClient;
    });

    const selectedClientObj = clients.find(
        (c) => c.id.toString() === selectedClientId,
    );

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) {
                return;
            }

            router.reload({
                only: ['projects', 'trashedProjects', 'auth'],
                // @ts-expect-error -- preserveScroll is accepted at runtime
                preserveScroll: true,
            });
        }, 15000);

        return () => clearInterval(interval);
    }, [isLoggingOut]);

    const handleMarkRead = (id: number) => {
        router.post(
            `/admin/notifications/${id}/read`,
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
            `/admin/notifications/${notificationId}/read`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (taskId) {
                        router.visit(`/admin/tasks/${taskId}`);
                    }
                },
            },
        );
    };

    const handleMarkAllRead = () => {
        router.post(
            '/admin/notifications/read-all',
            {},
            {
                preserveScroll: true,
            },
        );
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
            },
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
                project_manager_id: editingProject.project_manager
                    ? editingProject.project_manager.id.toString()
                    : '',
                name: editingProject.name,
                description: editingProject.description || '',
                status: editingProject.status,
            });
            editForm.clearErrors();
        }
    }, [editingProject]);

    const handleUpdateProject = (e: FormEvent) => {
        e.preventDefault();

        if (!editingProject) {
            return;
        }

        editForm.put(`/admin/projects/${editingProject.id}`, {
            onSuccess: () => {
                setEditingProject(null);
                editForm.reset();
            },
        });
    };

    const handleDeleteProject = (project: Project) => {
        if (
            confirm(
                `Are you sure you want to temporarily delete project "${project.name}"? Active tasks and assignments will be hidden, but saved in the database.`,
            )
        ) {
            router.delete(`/admin/projects/${project.id}`, {
                preserveScroll: true,
            });
        }
    };

    const handleRestoreProject = (projectId: number) => {
        router.post(
            `/admin/projects/${projectId}/restore`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    return (
        <>
            <Head title="Projects Registry" />
            <div className="bg-slate-955 bg-slate-955 flex min-h-screen flex-col bg-slate-950 font-sans text-slate-100 md:flex-row">
                {/* Left Sidebar */}
                <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-800 bg-slate-900/40 p-6 backdrop-blur-xl md:w-64 md:border-r md:border-b-0">
                    <div className="space-y-8">
                        <div className="flex items-center gap-3">
                            <CGLogo
                                size={40}
                                className="rounded-xl shadow-lg shadow-violet-500/25"
                            />
                            <div>
                                <h1 className="leading-tight font-bold text-white">
                                    Admin Portal
                                </h1>
                                <span className="text-xs font-medium text-indigo-400">
                                    CG Task Flow
                                </span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <Link
                                href="/admin/dashboard"
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                            >
                                <CheckSquare className="h-5 w-5" />
                                Tasks Board
                            </Link>
                            <Link
                                href="/admin/projects"
                                className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-600/10 px-4 py-3 text-sm font-semibold text-violet-400 transition-all"
                            >
                                <FolderKanban className="h-5 w-5" />
                                Projects
                            </Link>
                            <Link
                                href="/admin/clients"
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                            >
                                <Users className="h-5 w-5" />
                                Clients Registry
                            </Link>
                            <Link
                                href="/admin/staff"
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                            >
                                <Users className="h-5 w-5" />
                                Team Staff
                            </Link>
                            <Link
                                href="/admin/reports"
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                            >
                                <BarChart3 className="h-5 w-5" />
                                Reports
                            </Link>
                        </nav>
                    </div>

                    <div className="mt-8 border-t border-slate-800 pt-6 md:mt-0">
                        <div className="mb-4 flex items-center gap-3 px-2">
                            <div className="text-slate-350 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 font-bold">
                                {auth.admin.name.charAt(0)}
                            </div>
                            <div className="truncate">
                                <p className="truncate text-xs font-semibold text-white">
                                    {auth.admin.name}
                                </p>
                                <p className="truncate text-[10px] text-slate-500">
                                    {auth.admin.email}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="hover:bg-rose-955/20 flex w-full items-center gap-3 rounded-xl border border-transparent px-4 py-2.5 text-sm font-medium text-slate-400 transition-all hover:border-rose-900/30 hover:text-rose-400"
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
                                Projects
                            </h2>
                            <p className="mt-1 text-sm text-slate-400">
                                Manage active company projects and associate
                                tasks.
                            </p>
                        </div>

                        <button
                            onClick={() => setShowNotifications(true)}
                            className="text-slate-355 relative inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition-all hover:bg-slate-800 hover:text-white"
                        >
                            <Bell className="h-5 w-5" />
                            {auth.admin.unread_notifications_count > 0 && (
                                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[9px] font-extrabold text-white shadow-lg shadow-rose-600/30">
                                    {auth.admin.unread_notifications_count}
                                </span>
                            )}
                        </button>
                    </div>

                    {flash.success && (
                        <div className="flex items-center gap-3 rounded-xl border border-emerald-900/60 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-400 lg:col-span-3">
                            <CheckSquare className="h-5 w-5 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {/* Left 2 Columns: Project List */}
                    <div className="space-y-6 lg:col-span-2">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6 backdrop-blur-xl">
                            <div className="mb-6 flex items-center justify-between">
                                <h3 className="text-lg font-bold text-white">
                                    Active Projects
                                </h3>
                                <button
                                    onClick={() => setShowTrashedModal(true)}
                                    className="text-slate-350 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold whitespace-nowrap transition-all hover:bg-slate-800 hover:text-white"
                                >
                                    <Trash2 className="h-3.5 w-3.5 text-violet-400" />
                                    Deleted Projects ({trashedProjects.length})
                                </button>
                            </div>

                            {/* Filter Bar */}
                            <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-800/60 bg-slate-950/40 p-4 sm:grid-cols-2">
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Search className="h-3.5 w-3.5" />
                                    </span>
                                    <input
                                        type="text"
                                        placeholder="Filter by Project Name..."
                                        value={searchProjectName}
                                        onChange={(e) =>
                                            setSearchProjectName(e.target.value)
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2 pr-3 pl-9 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                                    />
                                </div>
                                <div className="relative" ref={dropdownRef}>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setIsClientDropdownOpen(
                                                !isClientDropdownOpen,
                                            )
                                        }
                                        className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-2 text-left text-xs text-white focus:border-violet-500 focus:outline-none"
                                    >
                                        <span className="truncate">
                                            {selectedClientId === 'all'
                                                ? 'All Clients'
                                                : selectedClientObj
                                                  ? `${selectedClientObj.name} (${selectedClientObj.company_name})`
                                                  : 'All Clients'}
                                        </span>
                                        <ChevronDown className="ml-1.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                                    </button>

                                    {isClientDropdownOpen && (
                                        <div className="border-slate-850 absolute right-0 left-0 z-20 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/95 p-2 shadow-2xl backdrop-blur-md">
                                            <div className="relative mb-2">
                                                <span className="absolute inset-y-0 left-0 flex items-center pl-2 text-slate-500">
                                                    <Search className="h-3 w-3" />
                                                </span>
                                                <input
                                                    type="text"
                                                    placeholder="Search Client..."
                                                    value={clientSearchQuery}
                                                    onChange={(e) =>
                                                        setClientSearchQuery(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="border-slate-850 block w-full rounded-lg border border-slate-800 bg-slate-950/80 py-1.5 pr-2.5 pl-7 text-[11px] text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedClientId(
                                                            'all',
                                                        );
                                                        setIsClientDropdownOpen(
                                                            false,
                                                        );
                                                        setClientSearchQuery(
                                                            '',
                                                        );
                                                    }}
                                                    className={`w-full rounded-lg px-2 py-1.5 text-left text-[11px] transition-all ${
                                                        selectedClientId ===
                                                        'all'
                                                            ? 'bg-violet-600/20 font-semibold text-violet-400'
                                                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                                    }`}
                                                >
                                                    All Clients
                                                </button>
                                                {clients
                                                    .filter(
                                                        (c) =>
                                                            c.name
                                                                .toLowerCase()
                                                                .includes(
                                                                    clientSearchQuery.toLowerCase(),
                                                                ) ||
                                                            (
                                                                c.company_name ??
                                                                ''
                                                            )
                                                                .toLowerCase()
                                                                .includes(
                                                                    clientSearchQuery.toLowerCase(),
                                                                ),
                                                    )
                                                    .map((c) => (
                                                        <button
                                                            key={c.id}
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedClientId(
                                                                    c.id.toString(),
                                                                );
                                                                setIsClientDropdownOpen(
                                                                    false,
                                                                );
                                                                setClientSearchQuery(
                                                                    '',
                                                                );
                                                            }}
                                                            className={`w-full truncate rounded-lg px-2 py-1.5 text-left text-[11px] transition-all ${
                                                                selectedClientId ===
                                                                c.id.toString()
                                                                    ? 'bg-violet-600/20 font-semibold text-violet-400'
                                                                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                                            }`}
                                                        >
                                                            {c.name} (
                                                            {c.company_name})
                                                        </button>
                                                    ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {projects.length === 0 ? (
                                <div className="py-12 text-center text-slate-500">
                                    <FolderKanban className="mx-auto mb-3 h-10 w-10 text-slate-700" />
                                    <p className="text-sm">
                                        No projects created yet. Use the project
                                        form to register one.
                                    </p>
                                </div>
                            ) : filteredProjects.length === 0 ? (
                                <div className="py-12 text-center text-slate-500">
                                    <Search className="mx-auto mb-3 h-10 w-10 text-slate-700" />
                                    <p className="text-sm">
                                        No projects match the active filters.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {filteredProjects.map((project) => (
                                        <div
                                            key={project.id}
                                            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800/80 bg-slate-950/60 p-5 transition-all duration-200 hover:border-slate-700 sm:flex-row sm:items-center"
                                        >
                                            <div className="max-w-[60%] space-y-1.5">
                                                <div className="flex items-center gap-2.5">
                                                    <h4 className="text-base leading-snug font-bold text-white">
                                                        {project.name}
                                                    </h4>
                                                    <span
                                                        className={`rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                                                            project.status ===
                                                            'completed'
                                                                ? 'border-emerald-900 bg-emerald-950/60 text-emerald-400'
                                                                : 'text-indigo-455 border-indigo-900 bg-indigo-950/60 text-indigo-400'
                                                        }`}
                                                    >
                                                        {project.status}
                                                    </span>
                                                </div>
                                                <p className="line-clamp-2 text-xs text-slate-400">
                                                    {project.description ||
                                                        'No description provided.'}
                                                </p>
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500">
                                                    <span className="flex items-center gap-1">
                                                        <Building className="h-3.5 w-3.5 text-indigo-500/70" />
                                                        Client:{' '}
                                                        {project.client.name} (
                                                        {
                                                            project.client
                                                                .company_name
                                                        }
                                                        )
                                                    </span>
                                                    <span className="flex items-center gap-1">
                                                        <Users className="h-3.5 w-3.5 text-violet-500/70" />
                                                        Manager:{' '}
                                                        {project.project_manager
                                                            ? project
                                                                  .project_manager
                                                                  .name
                                                            : 'Unassigned'}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex shrink-0 flex-row items-end gap-3 self-start sm:flex-col sm:self-center">
                                                <div className="mb-1 text-left sm:text-right">
                                                    <span className="block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                                        Total Tasks
                                                    </span>
                                                    <span className="text-sm font-bold text-white">
                                                        {project.tasks_count}{' '}
                                                        tasks
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() =>
                                                            setEditingProject(
                                                                project,
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition-all hover:bg-slate-800 hover:text-white"
                                                        title="Edit Project"
                                                    >
                                                        <Edit2 className="h-3 w-3 text-violet-400" />
                                                        Edit
                                                    </button>
                                                    <button
                                                        onClick={() =>
                                                            handleDeleteProject(
                                                                project,
                                                            )
                                                        }
                                                        className="hover:bg-rose-955/30 inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-400 transition-all hover:border-rose-900/55 hover:text-rose-400"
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
                            <h3 className="mb-6 flex items-center gap-2 text-lg font-bold text-white">
                                <PlusCircle className="h-5 w-5 text-violet-400" />
                                Register New Project
                            </h3>

                            {clients.length === 0 ? (
                                <p className="text-xs text-slate-500">
                                    No registered clients available. Register a
                                    client first.
                                </p>
                            ) : (
                                <form onSubmit={submit} className="space-y-4">
                                    <div>
                                        <label
                                            className="text-slate-405 mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                            htmlFor="client_id"
                                        >
                                            Select Client
                                        </label>
                                        <select
                                            id="client_id"
                                            value={data.client_id}
                                            onChange={(e) =>
                                                setData(
                                                    'client_id',
                                                    e.target.value,
                                                )
                                            }
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                            required
                                        >
                                            <option value="">
                                                Choose Client...
                                            </option>
                                            {clients.map((c) => (
                                                <option
                                                    key={c.id}
                                                    value={c.id.toString()}
                                                >
                                                    {c.name} ({c.company_name})
                                                </option>
                                            ))}
                                        </select>
                                        {errors.client_id && (
                                            <p className="mt-1 text-xs text-rose-500">
                                                {errors.client_id}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                            htmlFor="project_manager_id"
                                        >
                                            Assign Project Manager
                                        </label>
                                        <select
                                            id="project_manager_id"
                                            value={data.project_manager_id}
                                            onChange={(e) =>
                                                setData(
                                                    'project_manager_id',
                                                    e.target.value,
                                                )
                                            }
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                        >
                                            <option value="">
                                                No Manager Assigned
                                            </option>
                                            {managers.map((m) => (
                                                <option
                                                    key={m.id}
                                                    value={m.id.toString()}
                                                >
                                                    {m.name}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.project_manager_id && (
                                            <p className="mt-1 text-xs text-rose-500">
                                                {errors.project_manager_id}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                            htmlFor="name"
                                        >
                                            Project Name
                                        </label>
                                        <input
                                            id="name"
                                            type="text"
                                            value={data.name}
                                            onChange={(e) =>
                                                setData('name', e.target.value)
                                            }
                                            className="bg-slate-955/50 block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                            placeholder="API Gateway Design"
                                            required
                                        />
                                        {errors.name && (
                                            <p className="mt-1 text-xs text-rose-500">
                                                {errors.name}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                            htmlFor="description"
                                        >
                                            Project Description
                                        </label>
                                        <textarea
                                            id="description"
                                            value={data.description}
                                            onChange={(e) =>
                                                setData(
                                                    'description',
                                                    e.target.value,
                                                )
                                            }
                                            className="bg-slate-955/50 block h-24 w-full resize-none rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                            placeholder="Describe requirements..."
                                        />
                                        {errors.description && (
                                            <p className="mt-1 text-xs text-rose-500">
                                                {errors.description}
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex w-full items-center justify-center rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:bg-violet-500 disabled:opacity-50"
                                    >
                                        {processing
                                            ? 'Registering...'
                                            : 'Register Project'}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </main>
            </div>

            {/* Notifications Drawer */}
            {showNotifications && (
                <div className="bg-slate-955/80 fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-slate-800 bg-slate-900 p-6 shadow-2xl">
                        <div className="mb-6 flex items-center justify-between border-b border-slate-800 pb-4">
                            <div className="flex items-center gap-2">
                                <Bell className="h-5 w-5 text-violet-400" />
                                <h3 className="text-lg font-bold text-white">
                                    Activity Alerts
                                </h3>
                                {auth.admin.unread_notifications_count > 0 && (
                                    <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                        {auth.admin.unread_notifications_count}{' '}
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

                        {auth.admin.notifications.length > 0 && (
                            <div className="mb-4 flex justify-end">
                                <button
                                    onClick={handleMarkAllRead}
                                    className="flex items-center gap-1.5 text-xs font-bold text-violet-400 hover:text-violet-300"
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
                                    className={`rounded-xl border p-4 transition-all duration-200 ${
                                        !n.read_at
                                            ? 'border-violet-900/40 bg-violet-950/20 hover:border-violet-800/60'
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
                                                className="shrink-0 text-[10px] font-semibold text-violet-400 hover:text-white"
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
                                                className="flex cursor-pointer items-center gap-1 text-[10px] font-bold text-violet-400 hover:text-white"
                                            >
                                                View Task{' '}
                                                <ArrowRight className="h-3 w-3" />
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
                    <div className="relative w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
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

                        <h3 className="mb-2 flex items-center gap-2 text-lg font-bold text-white">
                            <Edit2 className="h-5 w-5 text-violet-400" />
                            Edit Project Details
                        </h3>
                        <p className="mb-6 text-xs text-slate-500">
                            Update attributes for project: {editingProject.name}
                            .
                        </p>

                        <form
                            onSubmit={handleUpdateProject}
                            className="space-y-4"
                        >
                            <div>
                                <label
                                    className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_client_id"
                                >
                                    Associate Client
                                </label>
                                <select
                                    id="edit_client_id"
                                    value={editForm.data.client_id}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'client_id',
                                            e.target.value,
                                        )
                                    }
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    required
                                >
                                    {clients.map((c) => (
                                        <option
                                            key={c.id}
                                            value={c.id.toString()}
                                        >
                                            {c.name} ({c.company_name})
                                        </option>
                                    ))}
                                </select>
                                {editForm.errors.client_id && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {editForm.errors.client_id}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_project_manager_id"
                                >
                                    Assign Project Manager
                                </label>
                                <select
                                    id="edit_project_manager_id"
                                    value={editForm.data.project_manager_id}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'project_manager_id',
                                            e.target.value,
                                        )
                                    }
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                >
                                    <option value="">
                                        No Manager Assigned
                                    </option>
                                    {managers.map((m) => (
                                        <option
                                            key={m.id}
                                            value={m.id.toString()}
                                        >
                                            {m.name}
                                        </option>
                                    ))}
                                </select>
                                {editForm.errors.project_manager_id && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {editForm.errors.project_manager_id}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_name"
                                >
                                    Project Name
                                </label>
                                <input
                                    id="edit_name"
                                    type="text"
                                    value={editForm.data.name}
                                    onChange={(e) =>
                                        editForm.setData('name', e.target.value)
                                    }
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    required
                                />
                                {editForm.errors.name && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {editForm.errors.name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_description"
                                >
                                    Project Description
                                </label>
                                <textarea
                                    id="edit_description"
                                    value={editForm.data.description}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'description',
                                            e.target.value,
                                        )
                                    }
                                    className="block h-24 w-full resize-none rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                />
                                {editForm.errors.description && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {editForm.errors.description}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    className="text-slate-405 mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_status"
                                >
                                    Project Status
                                </label>
                                <select
                                    id="edit_status"
                                    value={editForm.data.status}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'status',
                                            e.target.value as any,
                                        )
                                    }
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    required
                                >
                                    <option value="active">Active</option>
                                    <option value="completed">Completed</option>
                                </select>
                                {editForm.errors.status && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {editForm.errors.status}
                                    </p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={editForm.processing}
                                className="inline-flex w-full items-center justify-center rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:bg-violet-500 disabled:opacity-50"
                            >
                                {editForm.processing
                                    ? 'Saving...'
                                    : 'Save Changes'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Deleted Projects Modal */}
            {showTrashedModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
                        <button
                            onClick={() => setShowTrashedModal(false)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white"
                            title="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        <h3 className="mb-2 flex items-center gap-2 text-lg font-bold text-white">
                            <Trash2 className="h-5 w-5 text-violet-400" />
                            Temporarily Deleted Projects
                        </h3>
                        <p className="mb-6 text-xs text-slate-500">
                            Restore projects to re-enable their assignments and
                            lists.
                        </p>

                        <div className="max-h-[50vh] min-h-[200px] flex-1 space-y-3 overflow-y-auto pr-1">
                            {trashedProjects.length === 0 ? (
                                <div className="py-12 text-center text-slate-500">
                                    <FolderKanban className="mx-auto mb-3 h-10 w-10 text-slate-700" />
                                    <p className="text-sm">
                                        No deleted projects found.
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-800/60">
                                    {trashedProjects.map((project) => (
                                        <div
                                            key={project.id}
                                            className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                                        >
                                            <div>
                                                <h4 className="text-sm font-bold text-white">
                                                    {project.name}
                                                </h4>
                                                <p className="text-xs text-slate-400">
                                                    {project.description ||
                                                        'No description'}
                                                </p>
                                                <div className="mt-1 flex items-center gap-2">
                                                    <span className="text-[10px] font-semibold text-slate-500 uppercase">
                                                        Client:{' '}
                                                        {project.client.name}
                                                    </span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() =>
                                                    handleRestoreProject(
                                                        project.id,
                                                    )
                                                }
                                                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-violet-500/20 bg-violet-600/10 px-3.5 py-2 text-xs font-semibold text-violet-400 transition-all hover:bg-violet-600 hover:text-white"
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
