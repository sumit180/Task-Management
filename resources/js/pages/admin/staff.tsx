import { Head, Link, useForm, router } from '@inertiajs/react';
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
    UserCog,
    BarChart3,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState, useEffect } from 'react';
import CGLogo from '@/components/cg-logo';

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

export default function AdminStaff({
    staff,
    trashedStaff,
    managers,
    auth,
    flash,
}: StaffProps) {
    const [showNotifications, setShowNotifications] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
    const [showTrashedModal, setShowTrashedModal] = useState(false);
    const [roleFilter, setRoleFilter] = useState<
        'all' | 'project_manager' | 'employee'
    >('all');

    const filteredStaff = staff.filter(
        (s) => roleFilter === 'all' || s.role === roleFilter,
    );

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) {
                return;
            }

            router.reload({
                only: ['staff', 'trashedStaff', 'auth'],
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
            { preserveScroll: true },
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
            { preserveScroll: true },
        );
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
            },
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
                manager_id: editingStaff.manager
                    ? editingStaff.manager.id.toString()
                    : '',
            });
            editForm.clearErrors();
        }
    }, [editingStaff]);

    const handleUpdateStaff = (e: FormEvent) => {
        e.preventDefault();

        if (!editingStaff) {
            return;
        }

        editForm.put(`/admin/staff/${editingStaff.id}`, {
            onSuccess: () => {
                setEditingStaff(null);
                editForm.reset();
            },
        });
    };

    const handleDeleteStaff = (member: StaffMember) => {
        if (
            confirm(
                `Are you sure you want to temporarily delete staff member "${member.name}"? Their assignments will be hidden, but saved in the database.`,
            )
        ) {
            router.delete(`/admin/staff/${member.id}`, {
                preserveScroll: true,
            });
        }
    };

    const handleRestoreStaff = (staffId: number) => {
        router.post(
            `/admin/staff/${staffId}/restore`,
            {},
            { preserveScroll: true },
        );
    };

    const roleBadge = (role: StaffMember['role']) =>
        role === 'project_manager'
            ? 'bg-sky-950/60 text-sky-400 border-sky-900'
            : 'bg-amber-950/60 text-amber-400 border-amber-900';

    return (
        <>
            <Head title="Team Staff" />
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
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                            >
                                <Users className="h-5 w-5" />
                                Clients Registry
                            </Link>
                            <Link
                                href="/admin/staff"
                                className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-600/10 px-4 py-3 text-sm font-semibold text-violet-400 transition-all"
                            >
                                <UserCog className="h-5 w-5" />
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
                    {/* Header Banner */}
                    <div className="flex items-start justify-between gap-4 lg:col-span-3">
                        <div>
                            <h2 className="text-3xl font-extrabold tracking-tight text-white">
                                Team Staff
                            </h2>
                            <p className="mt-1 text-sm text-slate-400">
                                Register project managers and employees, and
                                manage the internal team.
                            </p>
                        </div>

                        <button
                            onClick={() => setShowNotifications(true)}
                            className="relative inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition-all hover:bg-slate-800 hover:text-white"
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

                    {/* Left 2 Columns: Staff List */}
                    <div className="space-y-6 lg:col-span-2">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6 backdrop-blur-xl">
                            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                <h3 className="text-lg font-bold text-white">
                                    Registered Staff
                                </h3>
                                <div className="flex items-center gap-3">
                                    <select
                                        value={roleFilter}
                                        onChange={(e) =>
                                            setRoleFilter(e.target.value as any)
                                        }
                                        className="rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                                    >
                                        <option value="all">All Roles</option>
                                        <option value="project_manager">
                                            Project Managers
                                        </option>
                                        <option value="employee">
                                            Employees
                                        </option>
                                    </select>
                                    <button
                                        onClick={() =>
                                            setShowTrashedModal(true)
                                        }
                                        className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold whitespace-nowrap text-slate-300 transition-all hover:bg-slate-800 hover:text-white"
                                    >
                                        <Trash2 className="h-3.5 w-3.5 text-violet-400" />
                                        Deleted ({trashedStaff.length})
                                    </button>
                                </div>
                            </div>

                            {filteredStaff.length === 0 ? (
                                <div className="py-12 text-center text-slate-500">
                                    <UserCog className="mx-auto mb-3 h-10 w-10 text-slate-700" />
                                    <p className="text-sm">
                                        No staff members found. Use the
                                        registration form to add one.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {filteredStaff.map((member) => (
                                        <div
                                            key={member.id}
                                            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800/80 bg-slate-950/60 p-5 transition-all duration-200 hover:border-slate-700 sm:flex-row sm:items-center"
                                        >
                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-2.5">
                                                    <h4 className="text-base leading-snug font-bold text-white">
                                                        {member.name}
                                                    </h4>
                                                    <span
                                                        className={`rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase ${roleBadge(member.role)}`}
                                                    >
                                                        {member.role ===
                                                        'project_manager'
                                                            ? 'Project Manager'
                                                            : 'Employee'}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-400">
                                                    {member.email}
                                                </p>
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500">
                                                    {member.role ===
                                                    'project_manager' ? (
                                                        <span className="flex items-center gap-1">
                                                            <Briefcase className="h-3.5 w-3.5 text-sky-500/70" />
                                                            {member.managed_projects_count ??
                                                                0}{' '}
                                                            projects managed
                                                        </span>
                                                    ) : (
                                                        <>
                                                            <span className="flex items-center gap-1">
                                                                <CheckSquare className="h-3.5 w-3.5 text-amber-500/70" />
                                                                {member.assigned_tasks_count ??
                                                                    0}{' '}
                                                                tasks assigned
                                                            </span>
                                                            <span className="flex items-center gap-1">
                                                                <UserCog className="h-3.5 w-3.5 text-sky-500/70" />
                                                                Manager:{' '}
                                                                {member.manager
                                                                    ? member
                                                                          .manager
                                                                          .name
                                                                    : 'Unassigned'}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-2">
                                                <button
                                                    onClick={() =>
                                                        setEditingStaff(member)
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition-all hover:bg-slate-800 hover:text-white"
                                                    title="Edit Staff"
                                                >
                                                    <Edit2 className="h-3 w-3 text-violet-400" />
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        handleDeleteStaff(
                                                            member,
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-400 transition-all hover:border-rose-900/55 hover:bg-rose-950/30 hover:text-rose-400"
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
                            <h3 className="mb-6 flex items-center gap-2 text-lg font-bold text-white">
                                <PlusCircle className="h-5 w-5 text-violet-400" />
                                Register Staff Member
                            </h3>

                            <form onSubmit={submit} className="space-y-4">
                                <div>
                                    <label
                                        className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                        htmlFor="role"
                                    >
                                        Role
                                    </label>
                                    <select
                                        id="role"
                                        value={data.role}
                                        onChange={(e) =>
                                            setData('role', e.target.value)
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                        required
                                    >
                                        <option value="project_manager">
                                            Project Manager
                                        </option>
                                        <option value="employee">
                                            Employee
                                        </option>
                                    </select>
                                    {errors.role && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.role}
                                        </p>
                                    )}
                                </div>

                                {data.role === 'employee' && (
                                    <div>
                                        <label
                                            className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                            htmlFor="manager_id"
                                        >
                                            Reporting Manager
                                        </label>
                                        <select
                                            id="manager_id"
                                            value={data.manager_id}
                                            onChange={(e) =>
                                                setData(
                                                    'manager_id',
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
                                        {errors.manager_id && (
                                            <p className="mt-1 text-xs text-rose-500">
                                                {errors.manager_id}
                                            </p>
                                        )}
                                    </div>
                                )}

                                <div>
                                    <label
                                        className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                        htmlFor="name"
                                    >
                                        Full Name
                                    </label>
                                    <input
                                        id="name"
                                        type="text"
                                        value={data.name}
                                        onChange={(e) =>
                                            setData('name', e.target.value)
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        placeholder="John Doe"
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
                                        htmlFor="email"
                                    >
                                        Email Address
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) =>
                                            setData('email', e.target.value)
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        placeholder="staff@example.com"
                                        required
                                    />
                                    {errors.email && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.email}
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
                                    <input
                                        id="password"
                                        type="password"
                                        value={data.password}
                                        onChange={(e) =>
                                            setData('password', e.target.value)
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-sm text-white placeholder-slate-600 transition-colors focus:border-violet-500 focus:outline-none"
                                        placeholder="Min. 8 characters"
                                        required
                                    />
                                    {errors.password && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.password}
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
                                        : 'Register Staff'}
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
                                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 transition-all hover:bg-slate-700 hover:text-white"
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

            {/* Edit Staff Modal */}
            {editingStaff && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="relative w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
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

                        <h3 className="mb-2 flex items-center gap-2 text-lg font-bold text-white">
                            <Edit2 className="h-5 w-5 text-violet-400" />
                            Edit Staff Member
                        </h3>
                        <p className="mb-6 text-xs text-slate-500">
                            Update details for: {editingStaff.name}.
                        </p>

                        <form
                            onSubmit={handleUpdateStaff}
                            className="space-y-4"
                        >
                            <div>
                                <label
                                    className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_role"
                                >
                                    Role
                                </label>
                                <select
                                    id="edit_role"
                                    value={editForm.data.role}
                                    onChange={(e) =>
                                        editForm.setData('role', e.target.value)
                                    }
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    required
                                >
                                    <option value="project_manager">
                                        Project Manager
                                    </option>
                                    <option value="employee">Employee</option>
                                </select>
                                {editForm.errors.role && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {editForm.errors.role}
                                    </p>
                                )}
                            </div>

                            {editForm.data.role === 'employee' && (
                                <div>
                                    <label
                                        className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                        htmlFor="edit_manager_id"
                                    >
                                        Reporting Manager
                                    </label>
                                    <select
                                        id="edit_manager_id"
                                        value={editForm.data.manager_id}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'manager_id',
                                                e.target.value,
                                            )
                                        }
                                        className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    >
                                        <option value="">
                                            No Manager Assigned
                                        </option>
                                        {managers
                                            .filter(
                                                (m) => m.id !== editingStaff.id,
                                            )
                                            .map((m) => (
                                                <option
                                                    key={m.id}
                                                    value={m.id.toString()}
                                                >
                                                    {m.name}
                                                </option>
                                            ))}
                                    </select>
                                    {editForm.errors.manager_id && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {editForm.errors.manager_id}
                                        </p>
                                    )}
                                </div>
                            )}

                            <div>
                                <label
                                    className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_name"
                                >
                                    Full Name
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
                                    htmlFor="edit_email"
                                >
                                    Email Address
                                </label>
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
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    required
                                />
                                {editForm.errors.email && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {editForm.errors.email}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    className="mb-2 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
                                    htmlFor="edit_password"
                                >
                                    New Password (leave blank to keep current)
                                </label>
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
                                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                                    placeholder="••••••••"
                                />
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

            {/* Deleted Staff Modal */}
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
                            Temporarily Deleted Staff
                        </h3>
                        <p className="mb-6 text-xs text-slate-500">
                            Restore staff members to re-enable their access and
                            assignments.
                        </p>

                        <div className="max-h-[50vh] min-h-[200px] flex-1 space-y-3 overflow-y-auto pr-1">
                            {trashedStaff.length === 0 ? (
                                <div className="py-12 text-center text-slate-500">
                                    <UserCog className="mx-auto mb-3 h-10 w-10 text-slate-700" />
                                    <p className="text-sm">
                                        No deleted staff found.
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-800/60">
                                    {trashedStaff.map((member) => (
                                        <div
                                            key={member.id}
                                            className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                                        >
                                            <div>
                                                <h4 className="text-sm font-bold text-white">
                                                    {member.name}
                                                </h4>
                                                <p className="text-xs text-slate-400">
                                                    {member.email}
                                                </p>
                                                <span
                                                    className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase ${roleBadge(member.role)}`}
                                                >
                                                    {member.role ===
                                                    'project_manager'
                                                        ? 'Project Manager'
                                                        : 'Employee'}
                                                </span>
                                            </div>
                                            <button
                                                onClick={() =>
                                                    handleRestoreStaff(
                                                        member.id,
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
