import { Head, Link, useForm, router } from '@inertiajs/react';
import CGLogo from '@/components/cg-logo';
import {
    Users,
    FolderKanban,
    LogOut,
    PlusCircle,
    CheckSquare,
    Bell,
    Check,
    ArrowRight,
    Edit2,
    Trash2,
    RotateCcw,
    X,
    Briefcase,
    UserCog, BarChart3 } from 'lucide-react';
import { FormEvent, useState, useEffect } from 'react';

interface StaffMember {
    id: number;
    name: string;
    email: string;
    role: 'project_manager' | 'employee';
    manager?: { id: number; name: string } | null;
    managed_projects_count?: number;
    assigned_tasks_count?: number;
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

interface StaffProps {
    staff: StaffMember[];
    trashedStaff: StaffMember[];
    managers: StaffMember[];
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

export default function AdminStaff({ staff, trashedStaff, managers, auth, flash }: StaffProps) {
    const [showNotifications, setShowNotifications] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
    const [showTrashedModal, setShowTrashedModal] = useState(false);
    const [roleFilter, setRoleFilter] = useState<'all' | 'project_manager' | 'employee'>('all');

    const filteredStaff = staff.filter(s => roleFilter === 'all' || s.role === roleFilter);

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) return;
            router.reload({
                only: ['staff', 'trashedStaff', 'auth'],
                // @ts-ignore
                preserveScroll: true,
            });
        }, 15000);

        return () => clearInterval(interval);
    }, [isLoggingOut]);

    const handleMarkRead = (id: number) => {
        router.post(`/admin/notifications/${id}/read`, {}, { preserveScroll: true });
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
        router.post('/admin/notifications/read-all', {}, { preserveScroll: true });
    };

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        role: 'employee',
        manager_id: '',
    });

    const handleLogout = () => {
        setIsLoggingOut(true);
        router.post('/admin/logout');
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/staff', {
            onSuccess: () => {
                reset();
            }
        });
    };

    const editForm = useForm({
        name: '',
        email: '',
        password: '',
        role: 'employee',
        manager_id: '',
    });

    useEffect(() => {
        if (editingStaff) {
            editForm.setData({
                name: editingStaff.name,
                email: editingStaff.email,
                password: '',
                role: editingStaff.role,
                manager_id: editingStaff.manager ? editingStaff.manager.id.toString() : '',
            });
            editForm.clearErrors();
        }
    }, [editingStaff]);

    const handleUpdateStaff = (e: FormEvent) => {
        e.preventDefault();
        if (!editingStaff) return;
        editForm.put(`/admin/staff/${editingStaff.id}`, {
            onSuccess: () => {
                setEditingStaff(null);
                editForm.reset();
            }
        });
    };

    const handleDeleteStaff = (member: StaffMember) => {
        if (confirm(`Are you sure you want to temporarily delete staff member "${member.name}"? Their assignments will be hidden, but saved in the database.`)) {
            router.delete(`/admin/staff/${member.id}`, { preserveScroll: true });
        }
    };

    const handleRestoreStaff = (staffId: number) => {
        router.post(`/admin/staff/${staffId}/restore`, {}, { preserveScroll: true });
    };

    const roleBadge = (role: StaffMember['role']) =>
        role === 'project_manager'
            ? 'bg-sky-950/60 text-sky-400 border-sky-900'
            : 'bg-amber-950/60 text-amber-400 border-amber-900';

    return (
        <>
            <Head title="Team Staff" />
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
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition-all text-sm"
                            >
                                <Users className="h-5 w-5" />
                                Clients Registry
                            </Link>
                            <Link
                                href="/admin/staff"
                                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-violet-600/10 text-violet-400 border border-violet-500/20 font-semibold text-sm transition-all"
                            >
                                <UserCog className="h-5 w-5" />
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

                    {/* Header Banner */}
                    <div className="lg:col-span-3 flex justify-between items-start gap-4">
                        <div>
                            <h2 className="text-3xl font-extrabold text-white tracking-tight">Team Staff</h2>
                            <p className="text-sm text-slate-400 mt-1">Register project managers and employees, and manage the internal team.</p>
                        </div>

                        <button
                            onClick={() => setShowNotifications(true)}
                            className="inline-flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 h-[42px] w-[42px] text-slate-300 hover:text-white relative transition-all shrink-0"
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

                    {/* Left 2 Columns: Staff List */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6 backdrop-blur-xl">

                            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
                                <h3 className="text-lg font-bold text-white">Registered Staff</h3>
                                <div className="flex items-center gap-3">
                                    <select
                                        value={roleFilter}
                                        onChange={(e) => setRoleFilter(e.target.value as any)}
                                        className="rounded-xl border border-slate-800 bg-slate-900/40 py-2 px-3 text-xs text-white focus:border-violet-500 focus:outline-none"
                                    >
                                        <option value="all">All Roles</option>
                                        <option value="project_manager">Project Managers</option>
                                        <option value="employee">Employees</option>
                                    </select>
                                    <button
                                        onClick={() => setShowTrashedModal(true)}
                                        className="inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white transition-all whitespace-nowrap"
                                    >
                                        <Trash2 className="h-3.5 w-3.5 text-violet-400" />
                                        Deleted ({trashedStaff.length})
                                    </button>
                                </div>
                            </div>

                            {filteredStaff.length === 0 ? (
                                <div className="text-center py-12 text-slate-500">
                                    <UserCog className="h-10 w-10 text-slate-700 mx-auto mb-3" />
                                    <p className="text-sm">No staff members found. Use the registration form to add one.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {filteredStaff.map((member) => (
                                        <div key={member.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border border-slate-800/80 bg-slate-950/60 hover:border-slate-700 transition-all duration-200">
                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-2.5">
                                                    <h4 className="font-bold text-white text-base leading-snug">{member.name}</h4>
                                                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${roleBadge(member.role)}`}>
                                                        {member.role === 'project_manager' ? 'Project Manager' : 'Employee'}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-400">{member.email}</p>
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                                                    {member.role === 'project_manager' ? (
                                                        <span className="flex items-center gap-1">
                                                            <Briefcase className="h-3.5 w-3.5 text-sky-500/70" />
                                                            {member.managed_projects_count ?? 0} projects managed
                                                        </span>
                                                    ) : (
                                                        <>
                                                            <span className="flex items-center gap-1">
                                                                <CheckSquare className="h-3.5 w-3.5 text-amber-500/70" />
                                                                {member.assigned_tasks_count ?? 0} tasks assigned
                                                            </span>
                                                            <span className="flex items-center gap-1">
                                                                <UserCog className="h-3.5 w-3.5 text-sky-500/70" />
                                                                Manager: {member.manager ? member.manager.name : 'Unassigned'}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0">
                                                <button
                                                    onClick={() => setEditingStaff(member)}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition-all"
                                                    title="Edit Staff"
                                                >
                                                    <Edit2 className="h-3 w-3 text-violet-400" />
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteStaff(member)}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-rose-950/30 hover:border-rose-900/55 hover:text-rose-400 text-xs font-semibold text-slate-400 transition-all"
                                                    title="Temporarily Delete"
                                                >
                                                    <Trash2 className="h-3 w-3 text-rose-500" />
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Register Staff Form */}
                    <div className="space-y-6">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/20 p-6 backdrop-blur-xl">
                            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                <PlusCircle className="h-5 w-5 text-violet-400" />
                                Register Staff Member
                            </h3>

                            <form onSubmit={submit} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="role">
                                        Role
                                    </label>
                                    <select
                                        id="role"
                                        value={data.role}
                                        onChange={(e) => setData('role', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3 text-sm text-white focus:border-violet-500 focus:outline-none"
                                        required
                                    >
                                        <option value="project_manager">Project Manager</option>
                                        <option value="employee">Employee</option>
                                    </select>
                                    {errors.role && <p className="text-xs text-rose-500 mt-1">{errors.role}</p>}
                                </div>

                                {data.role === 'employee' && (
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="manager_id">
                                            Reporting Manager
                                        </label>
                                        <select
                                            id="manager_id"
                                            value={data.manager_id}
                                            onChange={(e) => setData('manager_id', e.target.value)}
                                            className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3 text-sm text-white focus:border-violet-500 focus:outline-none"
                                        >
                                            <option value="">No Manager Assigned</option>
                                            {managers.map(m => (
                                                <option key={m.id} value={m.id.toString()}>{m.name}</option>
                                            ))}
                                        </select>
                                        {errors.manager_id && <p className="text-xs text-rose-500 mt-1">{errors.manager_id}</p>}
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="name">
                                        Full Name
                                    </label>
                                    <input
                                        id="name"
                                        type="text"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3.5 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        placeholder="John Doe"
                                        required
                                    />
                                    {errors.name && <p className="text-xs text-rose-500 mt-1">{errors.name}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="email">
                                        Email Address
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3.5 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        placeholder="staff@example.com"
                                        required
                                    />
                                    {errors.email && <p className="text-xs text-rose-500 mt-1">{errors.email}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="password">
                                        Password
                                    </label>
                                    <input
                                        id="password"
                                        type="password"
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3.5 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        placeholder="Min. 8 characters"
                                        required
                                    />
                                    {errors.password && <p className="text-xs text-rose-500 mt-1">{errors.password}</p>}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex w-full items-center justify-center rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:bg-violet-500 disabled:opacity-50"
                                >
                                    {processing ? 'Registering...' : 'Register Staff'}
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
                                className="text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg transition-all"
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

            {/* Edit Staff Modal */}
            {editingStaff && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
                        <button
                            onClick={() => {
                                setEditingStaff(null);
                                editForm.reset();
                            }}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white"
                            title="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                            <Edit2 className="h-5 w-5 text-violet-400" />
                            Edit Staff Member
                        </h3>
                        <p className="text-xs text-slate-500 mb-6">Update details for: {editingStaff.name}.</p>

                        <form onSubmit={handleUpdateStaff} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_role">
                                    Role
                                </label>
                                <select
                                    id="edit_role"
                                    value={editForm.data.role}
                                    onChange={(e) => editForm.setData('role', e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    required
                                >
                                    <option value="project_manager">Project Manager</option>
                                    <option value="employee">Employee</option>
                                </select>
                                {editForm.errors.role && <p className="text-xs text-rose-500 mt-1">{editForm.errors.role}</p>}
                            </div>

                            {editForm.data.role === 'employee' && (
                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_manager_id">
                                        Reporting Manager
                                    </label>
                                    <select
                                        id="edit_manager_id"
                                        value={editForm.data.manager_id}
                                        onChange={(e) => editForm.setData('manager_id', e.target.value)}
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    >
                                        <option value="">No Manager Assigned</option>
                                        {managers.filter(m => m.id !== editingStaff.id).map(m => (
                                            <option key={m.id} value={m.id.toString()}>{m.name}</option>
                                        ))}
                                    </select>
                                    {editForm.errors.manager_id && <p className="text-xs text-rose-500 mt-1">{editForm.errors.manager_id}</p>}
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_name">
                                    Full Name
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
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_email">
                                    Email Address
                                </label>
                                <input
                                    id="edit_email"
                                    type="email"
                                    value={editForm.data.email}
                                    onChange={(e) => editForm.setData('email', e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    required
                                />
                                {editForm.errors.email && <p className="text-xs text-rose-500 mt-1">{editForm.errors.email}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2" htmlFor="edit_password">
                                    New Password (leave blank to keep current)
                                </label>
                                <input
                                    id="edit_password"
                                    type="password"
                                    value={editForm.data.password}
                                    onChange={(e) => editForm.setData('password', e.target.value)}
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 px-3.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    placeholder="••••••••"
                                />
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

            {/* Deleted Staff Modal */}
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
                            Temporarily Deleted Staff
                        </h3>
                        <p className="text-xs text-slate-500 mb-6">Restore staff members to re-enable their access and assignments.</p>

                        <div className="flex-1 overflow-y-auto min-h-[200px] max-h-[50vh] pr-1 space-y-3">
                            {trashedStaff.length === 0 ? (
                                <div className="text-center py-12 text-slate-500">
                                    <UserCog className="h-10 w-10 text-slate-700 mx-auto mb-3" />
                                    <p className="text-sm">No deleted staff found.</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-800/60">
                                    {trashedStaff.map((member) => (
                                        <div key={member.id} className="py-3.5 flex items-center justify-between gap-4 first:pt-0 last:pb-0">
                                            <div>
                                                <h4 className="font-bold text-white text-sm">{member.name}</h4>
                                                <p className="text-xs text-slate-400">{member.email}</p>
                                                <span className={`inline-block mt-1 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${roleBadge(member.role)}`}>
                                                    {member.role === 'project_manager' ? 'Project Manager' : 'Employee'}
                                                </span>
                                            </div>
                                            <button
                                                onClick={() => handleRestoreStaff(member.id)}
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
