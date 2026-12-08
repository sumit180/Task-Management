import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    Users,
    FolderKanban,
    LogOut,
    UserPlus,
    Mail,
    Building,
    Key,
    CheckSquare,
    Bell,
    Check,
    ArrowRight,
    Edit2,
    Trash2,
    RotateCcw,
    X,
    Search,
    BarChart3,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState, useEffect } from 'react';
import CGLogo from '@/components/cg-logo';

interface Client {
    id: number;
    name: string;
    email: string;
    company_name: string;
    projects_count: number;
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

interface ClientsProps {
    clients: Client[];
    trashedClients: Client[];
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

export default function AdminClients({
    clients,
    trashedClients,
    auth,
    flash,
}: ClientsProps) {
    const [showNotifications, setShowNotifications] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [editingClient, setEditingClient] = useState<Client | null>(null);
    const [showTrashedModal, setShowTrashedModal] = useState(false);

    const [searchName, setSearchName] = useState('');
    const [searchEmail, setSearchEmail] = useState('');
    const [searchCompany, setSearchCompany] = useState('');

    const filteredClients = clients.filter((c) => {
        const matchesName = c.name
            .toLowerCase()
            .includes(searchName.toLowerCase());
        const matchesEmail = c.email
            .toLowerCase()
            .includes(searchEmail.toLowerCase());
        const matchesCompany = (c.company_name || '')
            .toLowerCase()
            .includes(searchCompany.toLowerCase());

        return matchesName && matchesEmail && matchesCompany;
    });

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) {
                return;
            }

            router.reload({
                only: ['clients', 'auth'],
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
        name: '',
        email: '',
        company_name: '',
        password: '',
    });

    const handleLogout = () => {
        setIsLoggingOut(true);
        router.post('/admin/logout');
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/clients', {
            onSuccess: () => {
                reset();
            },
        });
    };

    const editForm = useForm({
        name: '',
        email: '',
        company_name: '',
        password: '',
    });

    useEffect(() => {
        if (editingClient) {
            editForm.setData({
                name: editingClient.name,
                email: editingClient.email,
                company_name: editingClient.company_name || '',
                password: '',
            });
            editForm.clearErrors();
        }
    }, [editingClient]);

    const handleUpdateClient = (e: FormEvent) => {
        e.preventDefault();

        if (!editingClient) {
            return;
        }

        editForm.put(`/admin/clients/${editingClient.id}`, {
            onSuccess: () => {
                setEditingClient(null);
                editForm.reset();
            },
        });
    };

    const handleDeleteClient = (client: Client) => {
        if (
            confirm(
                `Are you sure you want to temporarily delete client "${client.name}"? They will not be able to log in, but their projects and tasks will be preserved.`,
            )
        ) {
            router.delete(`/admin/clients/${client.id}`, {
                preserveScroll: true,
            });
        }
    };

    const handleRestoreClient = (clientId: number) => {
        router.post(
            `/admin/clients/${clientId}/restore`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    return (
        <>
            <Head title="Client Registry" />
            <div className="flex min-h-screen flex-col bg-slate-950 font-sans text-slate-100 md:flex-row">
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
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                            >
                                <FolderKanban className="h-5 w-5" />
                                Projects
                            </Link>
                            <Link
                                href="/admin/clients"
                                className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-600/10 px-4 py-3 text-sm font-semibold text-violet-400 transition-all"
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
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 font-bold text-slate-300">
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
                                Clients Registry
                            </h2>
                            <p className="mt-1 text-sm text-slate-400">
                                Register new client accounts and view their
                                active workspaces.
                            </p>
                        </div>

                        <button
                            onClick={() => setShowNotifications(true)}
                            className="text-slate-350 relative inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 transition-all hover:bg-slate-800 hover:text-white"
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

                    {/* Left 2 Columns: Client List */}
                    <div className="space-y-6 lg:col-span-2">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6 backdrop-blur-xl">
                            <div className="mb-6 flex items-center justify-between">
                                <h3 className="text-lg font-bold text-white">
                                    Registered Clients
                                </h3>
                                <button
                                    onClick={() => setShowTrashedModal(true)}
                                    className="text-slate-350 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold whitespace-nowrap transition-all hover:bg-slate-800 hover:text-white"
                                >
                                    <Trash2 className="h-3.5 w-3.5 text-violet-400" />
                                    Deleted Clients ({trashedClients.length})
                                </button>
                            </div>

                            {/* Filter Bar */}
                            <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-800/60 bg-slate-950/40 p-4 sm:grid-cols-3">
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Search className="h-3.5 w-3.5" />
                                    </span>
                                    <input
                                        type="text"
                                        placeholder="Filter by Name..."
                                        value={searchName}
                                        onChange={(e) =>
                                            setSearchName(e.target.value)
                                        }
                                        className="border-slate-850 block w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2 pr-3 pl-9 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                                    />
                                </div>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Search className="h-3.5 w-3.5" />
                                    </span>
                                    <input
                                        type="text"
                                        placeholder="Filter by Email..."
                                        value={searchEmail}
                                        onChange={(e) =>
                                            setSearchEmail(e.target.value)
                                        }
                                        className="border-slate-850 block w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2 pr-3 pl-9 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                                    />
                                </div>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Search className="h-3.5 w-3.5" />
                                    </span>
                                    <input
                                        type="text"
                                        placeholder="Filter by Company..."
                                        value={searchCompany}
                                        onChange={(e) =>
                                            setSearchCompany(e.target.value)
                                        }
                                        className="border-slate-850 block w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2 pr-3 pl-9 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                                    />
                                </div>
                            </div>

                            {clients.length === 0 ? (
                                <div className="py-12 text-center text-slate-500">
                                    <Users className="mx-auto mb-3 h-10 w-10 text-slate-700" />
                                    <p className="text-sm">
                                        No clients registered yet. Use the
                                        registration form to create one.
                                    </p>
                                </div>
                            ) : filteredClients.length === 0 ? (
                                <div className="text-slate-550 py-12 text-center text-slate-500">
                                    <Search className="mx-auto mb-3 h-10 w-10 text-slate-700" />
                                    <p className="text-sm">
                                        No clients match the active filters.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {filteredClients.map((client) => (
                                        <div
                                            key={client.id}
                                            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800/80 bg-slate-950/60 p-5 transition-all duration-200 hover:border-slate-700 sm:flex-row sm:items-center"
                                        >
                                            <div className="space-y-1">
                                                <h4 className="text-base font-bold text-white">
                                                    {client.name}
                                                </h4>
                                                <p className="flex items-center gap-1.5 text-xs text-slate-400">
                                                    <Mail className="h-3.5 w-3.5 text-slate-500" />
                                                    {client.email}
                                                </p>
                                                {client.company_name && (
                                                    <p className="flex items-center gap-1.5 text-xs text-indigo-400">
                                                        <Building className="h-3.5 w-3.5 text-indigo-500/70" />
                                                        {client.company_name}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex shrink-0 flex-row items-end gap-3 self-start sm:flex-col sm:self-center">
                                                <div className="mb-1 text-left sm:text-right">
                                                    <span className="block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                                        Created Projects
                                                    </span>
                                                    <span className="text-sm font-bold text-white">
                                                        {client.projects_count}{' '}
                                                        projects
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() =>
                                                            setEditingClient(
                                                                client,
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition-all hover:bg-slate-800 hover:text-white"
                                                        title="Edit Client Details"
                                                    >
                                                        <Edit2 className="h-3 w-3 text-violet-400" />
                                                        Edit
                                                    </button>
                                                    <button
                                                        onClick={() =>
                                                            handleDeleteClient(
                                                                client,
                                                            )
                                                        }
                                                        className="text-slate-405 inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-400 transition-all hover:border-rose-900/55 hover:bg-rose-950/30 hover:text-rose-400"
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

                    {/* Right Column: Register Client Form */}
                    <div className="space-y-6">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/20 p-6 backdrop-blur-xl">
                            <h3 className="mb-6 flex items-center gap-2 text-lg font-bold text-white">
                                <UserPlus className="h-5 w-5 text-violet-400" />
                                Register New Client
                            </h3>

                            <form onSubmit={submit} className="space-y-4">
                                <div>
                                    <label
                                        className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                        htmlFor="name"
                                    >
                                        Client Name
                                    </label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                            <Users className="h-4 w-4" />
                                        </span>
                                        <input
                                            id="name"
                                            type="text"
                                            value={data.name}
                                            onChange={(e) =>
                                                setData('name', e.target.value)
                                            }
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:ring-1 focus:ring-violet-500 focus:outline-none"
                                            placeholder="John Doe"
                                            required
                                        />
                                    </div>
                                    {errors.name && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.name}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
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
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:ring-1 focus:ring-violet-500 focus:outline-none"
                                            placeholder="john@example.com"
                                            required
                                        />
                                    </div>
                                    {errors.email && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.email}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                        htmlFor="company_name"
                                    >
                                        Company / Agency Name
                                    </label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                            <Building className="h-4 w-4" />
                                        </span>
                                        <input
                                            id="company_name"
                                            type="text"
                                            value={data.company_name}
                                            onChange={(e) =>
                                                setData(
                                                    'company_name',
                                                    e.target.value,
                                                )
                                            }
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:ring-1 focus:ring-violet-500 focus:outline-none"
                                            placeholder="Acme Corp"
                                        />
                                    </div>
                                    {errors.company_name && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.company_name}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                        htmlFor="password"
                                    >
                                        Password
                                    </label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                            <Key className="h-4 w-4" />
                                        </span>
                                        <input
                                            id="password"
                                            type="password"
                                            value={data.password}
                                            onChange={(e) =>
                                                setData(
                                                    'password',
                                                    e.target.value,
                                                )
                                            }
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:ring-1 focus:ring-violet-500 focus:outline-none"
                                            placeholder="••••••••"
                                            required
                                        />
                                    </div>
                                    {errors.password && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex w-full items-center justify-center rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 transition-all duration-200 hover:bg-violet-500 hover:shadow-violet-500/30 disabled:opacity-50"
                                >
                                    {processing
                                        ? 'Registering...'
                                        : 'Register Account'}
                                </button>
                            </form>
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

                            {auth.admin.notifications.length === 0 && (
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
            {/* Edit Client Modal */}
            {editingClient && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="relative w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
                        <button
                            onClick={() => {
                                setEditingClient(null);
                                editForm.reset();
                            }}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white"
                            title="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        <h3 className="mb-2 flex items-center gap-2 text-lg font-bold text-white">
                            <Edit2 className="h-5 w-5 text-violet-400" />
                            Edit Client Details
                        </h3>
                        <p className="mb-6 text-xs text-slate-500">
                            Update credentials and details for{' '}
                            {editingClient.name}.
                        </p>

                        <form
                            onSubmit={handleUpdateClient}
                            className="space-y-4"
                        >
                            <div>
                                <label
                                    className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_name"
                                >
                                    Client Name
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                        <Users className="h-4 w-4" />
                                    </span>
                                    <input
                                        id="edit_name"
                                        type="text"
                                        value={editForm.data.name}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        required
                                    />
                                </div>
                                {editForm.errors.name && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {editForm.errors.name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_email"
                                >
                                    Email Address
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                        <Mail className="h-4 w-4" />
                                    </span>
                                    <input
                                        id="edit_email"
                                        type="email"
                                        value={editForm.data.email}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        required
                                    />
                                </div>
                                {editForm.errors.email && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {editForm.errors.email}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_company_name"
                                >
                                    Company / Agency Name
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                        <Building className="h-4 w-4" />
                                    </span>
                                    <input
                                        id="edit_company_name"
                                        type="text"
                                        value={editForm.data.company_name}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'company_name',
                                                e.target.value,
                                            )
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                    />
                                </div>
                                {editForm.errors.company_name && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {editForm.errors.company_name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_password"
                                >
                                    Password (leave blank to keep current)
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                                        <Key className="h-4 w-4" />
                                    </span>
                                    <input
                                        id="edit_password"
                                        type="password"
                                        value={editForm.data.password}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'password',
                                                e.target.value,
                                            )
                                        }
                                        className="bg-slate-955/50 block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        placeholder="••••••••"
                                    />
                                </div>
                                {editForm.errors.password && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {editForm.errors.password}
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

            {/* Deleted Clients Modal */}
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
                            Temporarily Deleted Clients
                        </h3>
                        <p className="mb-6 text-xs text-slate-500">
                            Restore clients to re-enable their account and
                            projects.
                        </p>

                        <div className="max-h-[50vh] min-h-[200px] flex-1 space-y-3 overflow-y-auto pr-1">
                            {trashedClients.length === 0 ? (
                                <div className="py-12 text-center text-slate-500">
                                    <Users className="text-slate-755 mx-auto mb-3 h-10 w-10 text-slate-700" />
                                    <p className="text-sm">
                                        No deleted clients found.
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-800/60">
                                    {trashedClients.map((client) => (
                                        <div
                                            key={client.id}
                                            className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                                        >
                                            <div>
                                                <h4 className="text-sm font-bold text-white">
                                                    {client.name}
                                                </h4>
                                                <p className="text-xs text-slate-400">
                                                    {client.email}
                                                </p>
                                                {client.company_name && (
                                                    <p className="text-[10px] font-semibold text-indigo-400">
                                                        {client.company_name}
                                                    </p>
                                                )}
                                            </div>
                                            <button
                                                onClick={() =>
                                                    handleRestoreClient(
                                                        client.id,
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
