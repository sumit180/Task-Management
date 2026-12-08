import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    CheckSquare,
    LogOut,
    ArrowLeft,
    Paperclip,
    MessageSquare,
    Send,
    Play,
    CheckCircle,
    X,
    ZoomIn,
    ZoomOut,
    PlusCircle,
    XCircle,
    UserCog,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState, useEffect, useRef } from 'react';
import CGLogo from '@/components/cg-logo';
import { sanitizeHtml } from '@/lib/sanitize-html';

interface Attachment {
    id: number;
    file_name: string;
    file_type: 'image' | 'video';
    url: string;
    uploaded_by: string;
    created_at: string;
}

interface ConversationMessage {
    id: number;
    message: string;
    staff_id: number;
    sender?: {
        id: number;
        name: string;
        role: 'project_manager' | 'employee';
    } | null;
    image_url?: string | null;
    created_at: string;
}

interface Task {
    id: number;
    title: string;
    description: string;
    status: 'todo' | 'in_progress' | 'review' | 'approved';
    due_date: string;
    project: {
        id: number;
        name: string;
        project_manager?: { id: number; name: string } | null;
    };
    attachments: Attachment[];
    conversations: ConversationMessage[];
}

interface TaskShowProps {
    task: Task;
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

export default function EmployeeTaskShow({ task, auth, flash }: TaskShowProps) {
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
    const [activeLightboxImage, setActiveLightboxImage] = useState<
        string | null
    >(null);
    const [zoomScale, setZoomScale] = useState<number>(1);
    const messageFileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) {
                return;
            }

            router.reload({
                only: ['task'],
                // @ts-expect-error -- preserveScroll is accepted at runtime
                preserveScroll: true,
            });
        }, 15000);

        return () => clearInterval(interval);
    }, [task.id, isLoggingOut]);

    const messageForm = useForm({
        message: '',
        image: null as File | null,
    });

    const handleLogout = () => {
        setIsLoggingOut(true);
        router.post('/staff/logout');
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        const items = e.clipboardData?.items;

        if (!items) {
            return;
        }

        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const file = items[i].getAsFile();

                if (file) {
                    messageForm.setData('image', file);
                    setImagePreviewUrl(URL.createObjectURL(file));
                    e.preventDefault();
                    break;
                }
            }
        }
    };

    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];

        if (file) {
            messageForm.setData('image', file);
            setImagePreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleMessageSubmit = (e: FormEvent) => {
        e.preventDefault();
        messageForm.post(`/employee/tasks/${task.id}/messages`, {
            onSuccess: () => {
                messageForm.reset();
                setImagePreviewUrl(null);
            },
        });
    };

    const handleStatusChange = (status: string) => {
        router.patch(
            `/employee/tasks/${task.id}/status`,
            { status },
            { preserveScroll: true },
        );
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
            <Head title={`Task Details: ${task.title}`} />
            <div className="flex min-h-screen flex-col bg-slate-950 font-sans text-slate-100 md:flex-row">
                {/* Left Sidebar */}
                <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-800 bg-slate-900/40 p-6 backdrop-blur-xl md:w-64 md:border-r md:border-b-0">
                    <div className="space-y-8">
                        <div className="flex items-center gap-3">
                            <CGLogo
                                size={40}
                                className="rounded-xl shadow-lg shadow-amber-500/25"
                            />
                            <div>
                                <h1 className="leading-tight font-bold text-white">
                                    Employee Hub
                                </h1>
                                <span className="text-xs font-medium text-amber-400">
                                    CG Task Flow
                                </span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <Link
                                href="/employee/dashboard"
                                className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-600/10 px-4 py-3 text-sm font-semibold text-amber-400 transition-all"
                            >
                                <CheckSquare className="h-5 w-5" />
                                My Tasks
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
                                    Employee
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
                <main className="flex-1 space-y-6 overflow-y-auto p-6 md:p-10">
                    {/* Header */}
                    <div>
                        <Link
                            href="/employee/dashboard"
                            className="mb-3 inline-flex items-center gap-2 text-xs text-slate-500 transition-colors hover:text-slate-300"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Back to My Tasks
                        </Link>

                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <span className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                    Project: {task.project.name}
                                </span>
                                <h2 className="mt-2 text-2xl font-bold text-white">
                                    {task.title}
                                </h2>
                                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                                    <UserCog className="h-3.5 w-3.5" />
                                    Project Manager:{' '}
                                    {task.project.project_manager
                                        ? task.project.project_manager.name
                                        : 'N/A'}
                                </p>
                            </div>

                            <div className="flex items-center gap-4">
                                {task.due_date && (
                                    <div className="text-left sm:text-right">
                                        <span className="block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                            Deadline
                                        </span>
                                        <span className="text-xs text-slate-300">
                                            {task.due_date}
                                        </span>
                                    </div>
                                )}
                                <span
                                    className={`rounded-full border px-3 py-1 text-xs font-bold ${getStatusColor(task.status)}`}
                                >
                                    {task.status
                                        .replace('_', ' ')
                                        .toUpperCase()}
                                </span>
                            </div>
                        </div>

                        {flash.success && (
                            <div className="mt-4 flex items-center gap-3 rounded-xl border border-emerald-900/60 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-400">
                                <CheckSquare className="h-5 w-5 shrink-0" />
                                <span>{flash.success}</span>
                            </div>
                        )}
                        {flash.error && (
                            <div className="mt-4 flex items-center gap-3 rounded-xl border border-rose-900/60 bg-rose-950/40 px-4 py-3 text-sm text-rose-400">
                                <XCircle className="h-5 w-5 shrink-0" />
                                <span>{flash.error}</span>
                            </div>
                        )}
                    </div>

                    {/* Work Actions Panel */}
                    <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/20 p-6">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <h3 className="text-sm font-bold text-white">
                                    Work Progress
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Start working on the task or submit it for
                                    review when done.
                                </p>
                            </div>

                            <div className="flex gap-3">
                                {task.status === 'todo' && (
                                    <button
                                        onClick={() =>
                                            handleStatusChange('in_progress')
                                        }
                                        className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 transition-all hover:bg-indigo-500"
                                    >
                                        <Play className="h-3.5 w-3.5" />
                                        Start Working
                                    </button>
                                )}
                                {task.status === 'in_progress' && (
                                    <button
                                        onClick={() =>
                                            handleStatusChange('review')
                                        }
                                        className="flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-amber-500/25 transition-all hover:bg-amber-500"
                                    >
                                        <CheckCircle className="h-3.5 w-3.5" />
                                        Submit for Review
                                    </button>
                                )}
                            </div>
                        </div>

                        {task.status === 'review' && (
                            <div className="flex items-center gap-3 rounded-xl border border-amber-900/40 bg-amber-950/20 p-4 text-xs text-amber-400">
                                <CheckCircle className="h-4 w-4 shrink-0" />
                                <span>
                                    Task submitted for review. Your project
                                    manager will check the work and update the
                                    status.
                                </span>
                            </div>
                        )}

                        {task.status === 'approved' && (
                            <div className="flex items-center gap-3 rounded-xl border border-emerald-900/40 bg-emerald-950/20 p-4 text-xs text-emerald-400">
                                <CheckCircle className="h-4 w-4 shrink-0" />
                                <span>
                                    This task has been approved and marked as
                                    completed. Great work!
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Task Description */}
                    <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/10 p-5">
                        <h3 className="border-b border-slate-800 pb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
                            Description
                        </h3>
                        {task.description ? (
                            <div
                                className="prose prose-invert prose-xs max-w-none text-xs leading-relaxed text-slate-300"
                                dangerouslySetInnerHTML={{
                                    __html: sanitizeHtml(task.description),
                                }}
                            />
                        ) : (
                            <p className="text-xs text-slate-500 italic">
                                No description provided yet.
                            </p>
                        )}
                    </div>

                    {/* Content Columns */}
                    <div className="grid gap-6 lg:grid-cols-2">
                        {/* Left Column: Attachments */}
                        <div className="space-y-6 rounded-3xl border border-slate-800 bg-slate-900/10 p-6">
                            <h3 className="flex items-center gap-2 text-base font-bold text-white">
                                <Paperclip className="h-5 w-5 text-amber-400" />
                                Task Materials ({task.attachments.length})
                            </h3>

                            {task.attachments.length === 0 ? (
                                <p className="py-12 text-center text-xs text-slate-500">
                                    No files uploaded on this task yet.
                                </p>
                            ) : (
                                <div className="space-y-6">
                                    {[...task.attachments]
                                        .reverse()
                                        .map((file) => (
                                            <div
                                                key={file.id}
                                                className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span
                                                        className="max-w-[200px] truncate font-mono text-[10px] text-slate-500"
                                                        title={file.file_name}
                                                    >
                                                        {file.file_name}
                                                    </span>
                                                    <span className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
                                                        Uploaded by{' '}
                                                        {file.uploaded_by}
                                                    </span>
                                                </div>

                                                {file.file_type === 'image' && (
                                                    <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-slate-800/40 bg-slate-900">
                                                        <img
                                                            src={file.url}
                                                            alt={file.file_name}
                                                            className="max-h-full max-w-full object-contain"
                                                        />
                                                    </div>
                                                )}

                                                {file.file_type === 'video' && (
                                                    <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
                                                        <video
                                                            src={file.url}
                                                            controls
                                                            className="h-full w-full object-contain"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                </div>
                            )}
                        </div>

                        {/* Right Column: Manager Conversation */}
                        <div className="flex h-[500px] flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/10 p-6">
                            <div>
                                <h3 className="mb-1 flex items-center gap-2 text-base font-bold text-white">
                                    <MessageSquare className="h-5 w-5 text-amber-400" />
                                    Manager Conversation
                                </h3>
                                <p className="mb-4 text-[10px] text-slate-500">
                                    Chat with your project manager about this
                                    task.
                                </p>

                                <div className="max-h-[320px] space-y-4 overflow-y-auto pr-2">
                                    {task.conversations.length === 0 ? (
                                        <p className="py-12 text-center text-xs text-slate-500">
                                            No messages yet. Say hello to your
                                            manager!
                                        </p>
                                    ) : (
                                        task.conversations.map((chat) => (
                                            <div
                                                key={chat.id}
                                                className={`flex max-w-[85%] flex-col space-y-1 ${
                                                    chat.staff_id ===
                                                    auth.staff.id
                                                        ? 'ml-auto items-end'
                                                        : 'mr-auto items-start'
                                                }`}
                                            >
                                                <span className="text-[10px] font-semibold text-slate-500">
                                                    {chat.sender
                                                        ? chat.sender.name
                                                        : 'Staff'}
                                                    {chat.sender?.role ===
                                                        'project_manager' &&
                                                        ' (Manager)'}
                                                </span>
                                                <div
                                                    className={`rounded-2xl p-3 text-xs leading-relaxed ${
                                                        chat.staff_id ===
                                                        auth.staff.id
                                                            ? 'rounded-tr-none bg-amber-600 text-white'
                                                            : 'rounded-tl-none border border-slate-800 bg-slate-900 text-slate-300'
                                                    }`}
                                                >
                                                    {chat.image_url && (
                                                        <div className="mb-2.5 flex max-w-[240px] items-center justify-center overflow-hidden rounded-lg border border-slate-800 bg-slate-950 transition-opacity hover:opacity-90">
                                                            <img
                                                                src={
                                                                    chat.image_url
                                                                }
                                                                alt="Shared"
                                                                className="max-h-28 max-w-full cursor-zoom-in object-contain"
                                                                onClick={() => {
                                                                    setActiveLightboxImage(
                                                                        chat.image_url!,
                                                                    );
                                                                    setZoomScale(
                                                                        1,
                                                                    );
                                                                }}
                                                            />
                                                        </div>
                                                    )}
                                                    {chat.message}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* Chat Form */}
                            <div className="mt-4 border-t border-slate-800/60 pt-4">
                                {imagePreviewUrl && (
                                    <div className="relative mb-2.5 inline-block">
                                        <img
                                            src={imagePreviewUrl}
                                            className="h-20 w-auto rounded-xl border border-slate-800 object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                messageForm.setData(
                                                    'image',
                                                    null,
                                                );
                                                setImagePreviewUrl(null);
                                            }}
                                            className="absolute -top-1.5 -right-1.5 rounded-full bg-rose-600 p-1 text-white shadow-lg hover:bg-rose-500"
                                            title="Remove image"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </div>
                                )}
                                <form
                                    onSubmit={handleMessageSubmit}
                                    className="flex gap-2"
                                >
                                    <input
                                        type="file"
                                        ref={messageFileInputRef}
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleFileInputChange}
                                    />
                                    <div className="flex flex-1 items-center rounded-xl border border-slate-800 bg-slate-950/80 transition-colors focus-within:border-amber-500">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                messageFileInputRef.current?.click()
                                            }
                                            className="py-2 pr-2 pl-3.5 text-slate-500 transition-colors hover:text-white"
                                            title="Upload image"
                                        >
                                            <PlusCircle className="h-5 w-5" />
                                        </button>
                                        <input
                                            type="text"
                                            value={messageForm.data.message}
                                            onChange={(e) =>
                                                messageForm.setData(
                                                    'message',
                                                    e.target.value,
                                                )
                                            }
                                            onPaste={handlePaste}
                                            className="w-full bg-transparent px-2 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none"
                                            placeholder="Message your manager (paste screenshot or click +)..."
                                            required={!messageForm.data.image}
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={messageForm.processing}
                                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-600 text-white transition-colors hover:bg-amber-500 disabled:opacity-40"
                                    >
                                        <Send className="h-4 w-4" />
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </main>
            </div>

            {activeLightboxImage && (
                <div
                    className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-md transition-all duration-300"
                    onClick={() => setActiveLightboxImage(null)}
                >
                    <div
                        className="absolute top-4 right-4 z-50 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-2 backdrop-blur-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() =>
                                setZoomScale((prev) =>
                                    Math.max(0.5, prev - 0.25),
                                )
                            }
                            className="rounded-xl p-2 text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                            title="Zoom Out"
                        >
                            <ZoomOut className="h-5 w-5" />
                        </button>
                        <span className="min-w-[40px] text-center font-mono text-xs font-bold text-slate-400 select-none">
                            {Math.round(zoomScale * 100)}%
                        </span>
                        <button
                            onClick={() =>
                                setZoomScale((prev) => Math.min(3, prev + 0.25))
                            }
                            className="rounded-xl p-2 text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                            title="Zoom In"
                        >
                            <ZoomIn className="h-5 w-5" />
                        </button>
                        <div className="mx-1 h-5 w-[1px] bg-slate-800"></div>
                        <button
                            onClick={() => setActiveLightboxImage(null)}
                            className="rounded-xl p-2 text-slate-400 transition-all hover:bg-rose-950/20 hover:text-rose-400"
                            title="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div
                        className="flex h-full w-full items-center justify-center overflow-auto"
                        onClick={() => setActiveLightboxImage(null)}
                    >
                        <img
                            src={activeLightboxImage}
                            alt="Preview"
                            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl transition-transform duration-200 select-none"
                            style={{ transform: `scale(${zoomScale})` }}
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                </div>
            )}
        </>
    );
}
