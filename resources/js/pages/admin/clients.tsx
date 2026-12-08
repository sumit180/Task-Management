import { Head, Link, useForm, router } from '@inertiajs/react';
import CGLogo from '@/components/cg-logo';
import { 
    Users, 
    FolderKanban, 
    LogOut, 
    UserPlus, 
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
    Search, BarChart3 } from 'lucide-react';
import { FormEvent, useState, useEffect } from 'react';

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

export default function AdminClients({ clients, trashedClients, auth, flash }: ClientsProps) {
    const [showNotifications, setShowNotifications] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [editingClient, setEditingClient] = useState<Client | null>(null);
    const [showTrashedModal, setShowTrashedModal] = useState(false);

    const [searchName, setSearchName] = useState('');
    const [searchEmail, setSearchEmail] = useState('');
    const [searchCompany, setSearchCompany] = useState('');

    const filteredClients = clients.filter(c => {
        const matchesName = c.name.toLowerCase().includes(searchName.toLowerCase());
        const matchesEmail = c.email.toLowerCase().includes(searchEmail.toLowerCase());
        const matchesCompany = (c.company_name || '').toLowerCase().includes(searchCompany.toLowerCase());
        return matchesName && matchesEmail && matchesCompany;
    });

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) return;
            router.reload({
                only: ['clients', 'auth'],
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
            }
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
        if (!editingClient) return;
        editForm.put(`/admin/clients/${editingClient.id}`, {
            onSuccess: () => {
                setEditingClient(null);
                editForm.reset();
            }
        });
    };

    const handleDeleteClient = (client: Client) => {
        if (confirm(`Are you sure you want to temporarily delete client "${client.name}"? They will not be able to log in, but their projects and tasks will be preserved.`)) {
            router.delete(`/admin/clients/${client.id}`, {
                preserveScroll: true
            });
        }
    };

    const handleRestoreClient = (clientId: number) => {
        router.post(`/admin/clients/${clientId}/restore`, {}, {
            preserveScroll: true
        });
    };

    return (
        <>
            <Head title="Client Registry" />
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
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition-all text-sm"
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
                                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-violet-600/10 text-violet-400 border border-violet-500/20 font-semibold text-sm transition-all"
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
                            <div className="h-8 w-8 rounded-lg bg-slate-800 flex items-center justify-center font-bold text-slate-300">
                                {auth.admin.name.charAt(0)}
                            </div>
                            <div className="truncate">
                                <p className="text-xs font-semibold text-white truncate">{auth.admin.name}</p>
                                <p className="text-[10px] text-slate-500 truncate">{auth.admin.email}</p>
                            </div>
                        </div>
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
                            <h2 className="text-3xl font-extrabold text-white tracking-tight">Clients Registry</h2>
                            <p className="text-sm text-slate-400 mt-1">Register new client accounts and view their active workspaces.</p>
                        </div>

                        <button
                            onClick={() => setShowNotifications(true)}
                            className="inline-flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 h-[42px] w-[42px] text-slate-350 hover:text-white relative transition-all shrink-0"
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

                    {/* Left 2 Columns: Client List */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6 backdrop-blur-xl">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-bold text-white">Registered Clients</h3>
                                <button
                                    onClick={() => setShowTrashedModal(true)}
                                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-350 hover:text-white transition-all whitespace-nowrap"
                                >
                                    <Trash2 className="h-3.5 w-3.5 text-violet-400" />
                                    Deleted Clients ({trashedClients.length})
                                </button>
                            </div>
                            
                            {/* Filter Bar */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 p-4 rounded-2xl border border-slate-800/60 bg-slate-950/40">
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                                        <Search className="h-3.5 w-3.5" />
                                    </span>
                                    <input
                                        type="text"
                                        placeholder="Filter by Name..."
                                        value={searchName}
                                        onChange={(e) => setSearchName(e.target.value)}
                                        className="block w-full rounded-xl border border-slate-850 border-slate-800 bg-slate-900/40 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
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
                                        onChange={(e) => setSearchEmail(e.target.value)}
                                        className="block w-full rounded-xl border border-slate-850 border-slate-800 bg-slate-900/40 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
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
                                        onChange={(e) => setSearchCompany(e.target.value)}
                                        className="block w-full rounded-xl border border-slate-850 border-slate-800 bg-slate-900/40 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                                    />
                                </div>
                            </div>
                            
                            {clients.length === 0 ? (
                                <div className="text-center py-12 text-slate-500">
                                    <Users className="h-10 w-10 text-slate-700 mx-auto mb-3" />
                                    <p className="text-sm">No clients registered yet. Use the registration form to create one.</p>
                                </div>
                            ) : filteredClients.length === 0 ? (
                                <div className="text-center py-12 text-slate-550 text-slate-500">
                                    <Search className="h-10 w-10 text-slate-700 mx-auto mb-3" />
                                    <p className="text-sm">No clients match the active filters.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {filteredClients.map((client) => (
                                        <div key={client.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border border-slate-800/80 bg-slate-950/60 hover:border-slate-700 transition-all duration-200">
                                            <div className="space-y-1">
                                                <h4 className="font-bold text-white text-base">{client.name}</h4>
                                                <p className="text-xs text-slate-400 flex items-center gap-1.5">
                                                    <Mail className="h-3.5 w-3.5 text-slate-500" />
                                                    {client.email}
                                                </p>
                                                {client.company_name && (
                                                    <p className="text-xs text-indigo-400 flex items-center gap-1.5">
                                                        <Building className="h-3.5 w-3.5 text-indigo-500/70" />
                                                        {client.company_name}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex flex-row sm:flex-col items-end gap-3 self-start sm:self-center shrink-0">
                                                <div className="text-left sm:text-right mb-1">
                                                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Created Projects</span>
                                                    <span className="text-sm font-bold text-white">{client.projects_count} projects</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => setEditingClient(client)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition-all"
                                                        title="Edit Client Details"
                                                    >
                                                        <Edit2 className="h-3 w-3 text-violet-400" />
                                                        Edit
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteClient(client)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-rose-950/30 hover:border-rose-900/55 hover:text-rose-400 text-xs font-semibold text-slate-405 text-slate-400 transition-all"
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
                            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                <UserPlus className="h-5 w-5 text-violet-400" />
                                Register New Client
                            </h3>

                            <form onSubmit={submit} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="name">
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
                                            onChange={(e) => setData('name', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                                            placeholder="John Doe"
                                            required
                                        />
                                    </div>
                                    {errors.name && <p className="text-xs text-rose-500 mt-1">{errors.name}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="email">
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
                                            onChange={(e) => setData('email', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                                            placeholder="john@example.com"
                                            required
                                        />
                                    </div>
                                    {errors.email && <p className="text-xs text-rose-500 mt-1">{errors.email}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="company_name">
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
                                            onChange={(e) => setData('company_name', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                                            placeholder="Acme Corp"
                                        />
                                    </div>
                                    {errors.company_name && <p className="text-xs text-rose-500 mt-1">{errors.company_name}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="password">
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
                                            onChange={(e) => setData('password', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                                            placeholder="••••••••"
                                            required
                                        />
                                    </div>
                                    {errors.password && <p className="text-xs text-rose-500 mt-1">{errors.password}</p>}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex w-full items-center justify-center rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 transition-all duration-200 hover:bg-violet-500 hover:shadow-violet-500/30 disabled:opacity-50"
                                >
                                    {processing ? 'Registering...' : 'Register Account'}
                                </button>
                            </form>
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
            {/* Edit Client Modal */}
            {editingClient && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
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
                        
                        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                            <Edit2 className="h-5 w-5 text-violet-400" />
                            Edit Client Details
                        </h3>
                        <p className="text-xs text-slate-500 mb-6">Update credentials and details for {editingClient.name}.</p>

                        <form onSubmit={handleUpdateClient} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_name">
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
                                        onChange={(e) => editForm.setData('name', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        required
                                    />
                                </div>
                                {editForm.errors.name && <p className="text-xs text-rose-500 mt-1">{editForm.errors.name}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_email">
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
                                        onChange={(e) => editForm.setData('email', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        required
                                    />
                                </div>
                                {editForm.errors.email && <p className="text-xs text-rose-500 mt-1">{editForm.errors.email}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_company_name">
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
                                        onChange={(e) => editForm.setData('company_name', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                    />
                                </div>
                                {editForm.errors.company_name && <p className="text-xs text-rose-500 mt-1">{editForm.errors.company_name}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_password">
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
                                        onChange={(e) => editForm.setData('password', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-955/50 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        placeholder="••••••••"
                                    />
                                </div>
                                {editForm.errors.password && <p className="text-xs text-rose-500 mt-1">{editForm.errors.password}</p>}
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

            {/* Deleted Clients Modal */}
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
                            Temporarily Deleted Clients
                        </h3>
                        <p className="text-xs text-slate-500 mb-6">Restore clients to re-enable their account and projects.</p>

                        <div className="flex-1 overflow-y-auto min-h-[200px] max-h-[50vh] pr-1 space-y-3">
                            {trashedClients.length === 0 ? (
                                <div className="text-center py-12 text-slate-500">
                                    <Users className="h-10 w-10 text-slate-755 text-slate-700 mx-auto mb-3" />
                                    <p className="text-sm">No deleted clients found.</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-800/60">
                                    {trashedClients.map((client) => (
                                        <div key={client.id} className="py-3.5 flex items-center justify-between gap-4 first:pt-0 last:pb-0">
                                            <div>
                                                <h4 className="font-bold text-white text-sm">{client.name}</h4>
                                                <p className="text-xs text-slate-400">{client.email}</p>
                                                {client.company_name && (
                                                    <p className="text-[10px] text-indigo-400 font-semibold">{client.company_name}</p>
                                                )}
                                            </div>
                                            <button
                                                onClick={() => handleRestoreClient(client.id)}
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
