import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    BarChart3,
    CheckSquare,
    Download,
    FolderKanban,
    History,
    LogOut,
    Users,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import CGLogo from '@/components/cg-logo';

interface ProjectRow {
    id: number;
    name: string;
    client: string | null;
    company: string | null;
    manager: string | null;
    status: string;
    total: number;
    todo: number;
    in_progress: number;
    review: number;
    approved: number;
    overdue: number;
    progress: number;
    created_in_period: number;
    approved_in_period: number;
}

interface OverdueTask {
    id: number;
    title: string;
    status: string;
    due_date: string;
    days_overdue: number;
    project: string | null;
    client: string | null;
    assignee: string | null;
}

interface Activity {
    id: number;
    task_id: number;
    task: string | null;
    from: string | null;
    to: string;
    by: string;
    at: string;
}

interface Filters {
    client_id: number | null;
    project_id: number | null;
    from: string | null;
    to: string | null;
}

interface ReportsProps {
    filters: Filters;
    summary: {
        projects: number;
        tasks: number;
        todo: number;
        in_progress: number;
        review: number;
        approved: number;
        overdue: number;
        completion: number;
        approved_in_period: number;
        created_in_period: number;
    };
    projects: ProjectRow[];
    overdue: OverdueTask[];
    activity: Activity[];
    clients: { id: number; name: string; company_name: string | null }[];
    projectOptions: { id: number; name: string; client_id: number }[];
    auth: { admin: { name: string; email: string } };
}

const statusLabel = (s: string | null) =>
    s
        ? s.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Created';

const statusClass: Record<string, string> = {
    todo: 'bg-slate-800 text-slate-300 border-slate-700',
    in_progress: 'bg-indigo-950 text-indigo-300 border-indigo-900',
    review: 'bg-amber-950 text-amber-300 border-amber-900',
    approved: 'bg-emerald-950 text-emerald-300 border-emerald-900',
};

export default function AdminReports({
    filters,
    summary,
    projects,
    overdue,
    activity,
    clients,
    projectOptions,
    auth,
}: ReportsProps) {
    const [form, setForm] = useState({
        client_id: filters.client_id?.toString() ?? '',
        project_id: filters.project_id?.toString() ?? '',
        from: filters.from ?? '',
        to: filters.to ?? '',
    });

    const query = () =>
        Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''));

    const applyFilters = (e: FormEvent) => {
        e.preventDefault();
        router.get('/admin/reports', query(), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const resetFilters = () => {
        setForm({ client_id: '', project_id: '', from: '', to: '' });
        router.get('/admin/reports');
    };

    const setRange = (days: number) => {
        const to = new Date();
        const from = new Date();
        from.setDate(to.getDate() - days + 1);
        const fmt = (d: Date) => d.toISOString().slice(0, 10);
        setForm({ ...form, from: fmt(from), to: fmt(to) });
    };

    const exportUrl = (type: 'projects' | 'tasks') =>
        `/admin/reports/export?${new URLSearchParams({ ...query(), type }).toString()}`;

    const visibleProjects = form.client_id
        ? projectOptions.filter(
              (p) => p.client_id.toString() === form.client_id,
          )
        : projectOptions;

    const periodLabel =
        filters.from || filters.to
            ? `${filters.from ?? 'start'} → ${filters.to ?? 'today'}`
            : 'All time';

    const cards = [
        { label: 'Projects', value: summary.projects, color: 'text-white' },
        { label: 'Total Tasks', value: summary.tasks, color: 'text-white' },
        {
            label: 'Completion',
            value: `${summary.completion}%`,
            color: 'text-emerald-400',
        },
        {
            label: 'In Progress',
            value: summary.in_progress,
            color: 'text-indigo-400',
        },
        { label: 'In Review', value: summary.review, color: 'text-amber-400' },
        { label: 'Overdue', value: summary.overdue, color: 'text-rose-400' },
        {
            label: 'Created in period',
            value: summary.created_in_period,
            color: 'text-sky-400',
        },
        {
            label: 'Approved in period',
            value: summary.approved_in_period,
            color: 'text-emerald-400',
        },
    ];

    const inputClass =
        'block w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2 px-3 text-xs text-white focus:border-violet-500 focus:outline-none';

    return (
        <>
            <Head title="Reports" />
            <div className="flex min-h-screen flex-col bg-slate-950 font-sans text-slate-100 md:flex-row">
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
                            {[
                                {
                                    href: '/admin/dashboard',
                                    label: 'Tasks Board',
                                    icon: CheckSquare,
                                },
                                {
                                    href: '/admin/projects',
                                    label: 'Projects',
                                    icon: FolderKanban,
                                },
                                {
                                    href: '/admin/clients',
                                    label: 'Clients Registry',
                                    icon: Users,
                                },
                                {
                                    href: '/admin/staff',
                                    label: 'Team Staff',
                                    icon: Users,
                                },
                            ].map(({ href, label, icon: Icon }) => (
                                <Link
                                    key={href}
                                    href={href}
                                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                                >
                                    <Icon className="h-5 w-5" />
                                    {label}
                                </Link>
                            ))}
                            <Link
                                href="/admin/reports"
                                className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-600/10 px-4 py-3 text-sm font-semibold text-violet-400 transition-all"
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
                            onClick={() => router.post('/admin/logout')}
                            className="flex w-full items-center gap-3 rounded-xl border border-transparent px-4 py-2.5 text-sm font-medium text-slate-400 transition-all hover:border-rose-900/30 hover:text-rose-400"
                        >
                            <LogOut className="h-4 w-4" />
                            Sign Out
                        </button>
                    </div>
                </aside>

                <main className="flex-1 space-y-8 overflow-y-auto p-6 md:p-10">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <h2 className="text-3xl font-extrabold tracking-tight text-white">
                                Reports
                            </h2>
                            <p className="mt-1 text-sm text-slate-400">
                                Client and project progress · {periodLabel}
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <a
                                href={exportUrl('projects')}
                                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-violet-500"
                            >
                                <Download className="h-4 w-4" /> Projects CSV
                            </a>
                            <a
                                href={exportUrl('tasks')}
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 transition-all hover:bg-slate-800"
                            >
                                <Download className="h-4 w-4" /> Tasks CSV
                            </a>
                        </div>
                    </div>

                    {/* Filters */}
                    <form
                        onSubmit={applyFilters}
                        className="grid grid-cols-1 items-end gap-3 rounded-2xl border border-slate-800/60 bg-slate-950/40 p-4 sm:grid-cols-2 lg:grid-cols-6"
                    >
                        <label className="space-y-1 lg:col-span-1">
                            <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                Client
                            </span>
                            <select
                                value={form.client_id}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        client_id: e.target.value,
                                        project_id: '',
                                    })
                                }
                                className={inputClass}
                            >
                                <option value="">All clients</option>
                                {clients.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                        {c.company_name
                                            ? ` (${c.company_name})`
                                            : ''}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="space-y-1 lg:col-span-1">
                            <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                Project
                            </span>
                            <select
                                value={form.project_id}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        project_id: e.target.value,
                                    })
                                }
                                className={inputClass}
                            >
                                <option value="">All projects</option>
                                {visibleProjects.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="space-y-1">
                            <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                From
                            </span>
                            <input
                                type="date"
                                value={form.from}
                                onChange={(e) =>
                                    setForm({ ...form, from: e.target.value })
                                }
                                className={inputClass}
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                To
                            </span>
                            <input
                                type="date"
                                value={form.to}
                                onChange={(e) =>
                                    setForm({ ...form, to: e.target.value })
                                }
                                className={inputClass}
                            />
                        </label>
                        <div className="flex gap-2 lg:col-span-2">
                            <button
                                type="button"
                                onClick={() => setRange(7)}
                                className="rounded-xl border border-slate-800 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                            >
                                7 days
                            </button>
                            <button
                                type="button"
                                onClick={() => setRange(30)}
                                className="rounded-xl border border-slate-800 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                            >
                                30 days
                            </button>
                            <button
                                type="submit"
                                className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                            >
                                Apply
                            </button>
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="rounded-xl px-3 py-2 text-xs text-slate-400 hover:text-white"
                            >
                                Reset
                            </button>
                        </div>
                    </form>

                    {/* Summary cards */}
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        {cards.map((c) => (
                            <div
                                key={c.label}
                                className="rounded-2xl border border-slate-800 bg-slate-900/20 p-4"
                            >
                                <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                    {c.label}
                                </p>
                                <h3
                                    className={`mt-1 text-2xl font-bold ${c.color}`}
                                >
                                    {c.value}
                                </h3>
                            </div>
                        ))}
                    </div>

                    {/* Per project */}
                    <section className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6">
                        <h3 className="mb-4 text-lg font-bold text-white">
                            Project progress
                        </h3>
                        {projects.length === 0 ? (
                            <p className="text-sm text-slate-500">
                                No projects match these filters.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="border-b border-slate-800 text-left text-[10px] tracking-wider text-slate-500 uppercase">
                                            <th className="py-2 pr-4">
                                                Project
                                            </th>
                                            <th className="py-2 pr-4">
                                                Client
                                            </th>
                                            <th className="py-2 pr-4">
                                                Manager
                                            </th>
                                            <th className="w-48 py-2 pr-4">
                                                Progress
                                            </th>
                                            <th className="py-2 pr-3 text-right">
                                                To Do
                                            </th>
                                            <th className="py-2 pr-3 text-right">
                                                In Progress
                                            </th>
                                            <th className="py-2 pr-3 text-right">
                                                Review
                                            </th>
                                            <th className="py-2 pr-3 text-right">
                                                Approved
                                            </th>
                                            <th className="py-2 pr-3 text-right">
                                                Overdue
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {projects.map((p) => (
                                            <tr
                                                key={p.id}
                                                className="border-b border-slate-800/60"
                                            >
                                                <td className="py-3 pr-4 font-semibold text-white">
                                                    {p.name}
                                                    {p.status ===
                                                        'completed' && (
                                                        <span className="ml-2 text-[9px] text-emerald-400">
                                                            COMPLETED
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 pr-4 text-slate-300">
                                                    {p.client ?? '—'}
                                                </td>
                                                <td className="py-3 pr-4 text-slate-400">
                                                    {p.manager ?? '—'}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                                                            <div
                                                                className="h-full bg-emerald-500"
                                                                style={{
                                                                    width: `${p.progress}%`,
                                                                }}
                                                            />
                                                        </div>
                                                        <span className="w-14 text-right text-slate-300">
                                                            {p.progress}%{' '}
                                                            <span className="text-slate-500">
                                                                ({p.approved}/
                                                                {p.total})
                                                            </span>
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="py-3 pr-3 text-right text-slate-300">
                                                    {p.todo}
                                                </td>
                                                <td className="py-3 pr-3 text-right text-indigo-300">
                                                    {p.in_progress}
                                                </td>
                                                <td className="py-3 pr-3 text-right text-amber-300">
                                                    {p.review}
                                                </td>
                                                <td className="py-3 pr-3 text-right text-emerald-300">
                                                    {p.approved}
                                                </td>
                                                <td
                                                    className={`py-3 pr-3 text-right ${p.overdue ? 'font-bold text-rose-400' : 'text-slate-500'}`}
                                                >
                                                    {p.overdue}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    <div className="grid gap-8 lg:grid-cols-2">
                        {/* Overdue */}
                        <section className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6">
                            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
                                <AlertTriangle className="h-5 w-5 text-rose-400" />{' '}
                                Overdue tasks ({overdue.length})
                            </h3>
                            {overdue.length === 0 ? (
                                <p className="text-sm text-slate-500">
                                    Nothing overdue. 🎉
                                </p>
                            ) : (
                                <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                                    {overdue.map((t) => (
                                        <li key={t.id}>
                                            <Link
                                                href={`/admin/tasks/${t.id}`}
                                                className="block rounded-xl border border-slate-800 bg-slate-950/40 p-3 hover:border-rose-900/60"
                                            >
                                                <div className="flex justify-between gap-2">
                                                    <span className="text-xs font-semibold text-white">
                                                        {t.title}
                                                    </span>
                                                    <span className="text-[10px] font-bold whitespace-nowrap text-rose-400">
                                                        {t.days_overdue} days
                                                        late
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-[10px] text-slate-500">
                                                    {t.project} ·{' '}
                                                    {t.client ?? '—'} · Due{' '}
                                                    {t.due_date}
                                                    {t.assignee
                                                        ? ` · ${t.assignee}`
                                                        : ''}
                                                </p>
                                                <span
                                                    className={`mt-2 inline-block rounded border px-2 py-0.5 text-[9px] ${statusClass[t.status] ?? ''}`}
                                                >
                                                    {statusLabel(t.status)}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>

                        {/* Activity */}
                        <section className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6">
                            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
                                <History className="h-5 w-5 text-violet-400" />{' '}
                                Status activity
                            </h3>
                            {activity.length === 0 ? (
                                <p className="text-sm text-slate-500">
                                    No status changes recorded in this period
                                    yet.
                                </p>
                            ) : (
                                <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                                    {activity.map((a) => (
                                        <li
                                            key={a.id}
                                            className="rounded-xl border border-slate-800 bg-slate-950/40 p-3"
                                        >
                                            <Link
                                                href={`/admin/tasks/${a.task_id}`}
                                                className="text-xs font-semibold text-white hover:text-violet-300"
                                            >
                                                {a.task ?? `Task #${a.task_id}`}
                                            </Link>
                                            <p className="mt-1 text-[10px] text-slate-400">
                                                {statusLabel(a.from)} →{' '}
                                                <span className="text-slate-200">
                                                    {statusLabel(a.to)}
                                                </span>{' '}
                                                by {a.by}
                                            </p>
                                            <p className="text-[10px] text-slate-600">
                                                {new Date(
                                                    a.at,
                                                ).toLocaleString()}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    </div>
                </main>
            </div>
        </>
    );
}
