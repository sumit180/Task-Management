import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    FolderKanban,
    CheckSquare,
    LogOut,
    ArrowLeft,
    Paperclip,
    MessageSquare,
    Send,
    ThumbsUp,
    ThumbsDown,
    Clock,
    XCircle,
    CheckCircle,
    Bell,
    Check,
    ArrowRight,
    X,
    ZoomIn,
    ZoomOut,
    PlusCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState, useEffect, useRef } from 'react';
import CGLogo from '@/components/cg-logo';
import RichTextEditor from '@/components/rich-text-editor';
import { sanitizeHtml } from '@/lib/sanitize-html';

interface Project {
    id: number;
    name: string;
}

interface Attachment {
    id: number;
    file_name: string;
    file_type: 'image' | 'video';
    url: string;
    uploaded_by: 'admin' | 'client';
    created_at: string;
}

interface Feedback {
    id: number;
    message: string;
    sender_type: 'admin' | 'client' | 'staff';
    sender?: {
        name: string;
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
    project: Project;
    attachments: Attachment[];
    feedbacks: Feedback[];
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

interface TaskShowProps {
    task: Task;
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

export default function ClientTaskShow({ task, auth, flash }: TaskShowProps) {
    const [showDisapproveInput, setShowDisapproveInput] = useState(false);

    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [toast, setToast] = useState<{
        message: string;
        type: 'success' | 'info';
    } | null>(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
    const [activeLightboxImage, setActiveLightboxImage] = useState<
        string | null
    >(null);
    const [zoomScale, setZoomScale] = useState<number>(1);
    const [showNotifications, setShowNotifications] = useState(false);
    const feedbackFileInputRef = useRef<HTMLInputElement>(null);
    const [prevFeedbacksCount, setPrevFeedbacksCount] = useState(
        task.feedbacks.length,
    );
    const [prevAttachmentsCount, setPrevAttachmentsCount] = useState(
        task.attachments.length,
    );
    const [prevStatus, setPrevStatus] = useState(task.status);

    const [isEditingDescription, setIsEditingDescription] = useState(false);
    const [editedDescription, setEditedDescription] = useState(
        task.description || '',
    );
    const [showDescModal, setShowDescModal] = useState(false);

    const isLongDescription =
        task.description &&
        task.description.replace(/<[^>]*>/g, '').length > 250;

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync with server props
        setEditedDescription(task.description || '');
    }, [task.description]);

    const handleSaveDescription = () => {
        router.put(
            `/client/tasks/${task.id}`,
            {
                description: editedDescription,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsEditingDescription(false);
                },
            },
        );
    };

    const showToast = (message: string, type: 'success' | 'info' = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    const handleMarkRead = (id: number) => {
        router.post(
            `/client/notifications/${id}/read`,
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
            `/client/notifications/${notificationId}/read`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (taskId) {
                        router.visit(`/client/tasks/${taskId}`);
                    }
                },
            },
        );
    };

    const handleMarkAllRead = () => {
        router.post(
            '/client/notifications/read-all',
            {},
            {
                preserveScroll: true,
            },
        );
    };

    useEffect(() => {
        // Detect new comments from admin
        if (task.feedbacks.length > prevFeedbacksCount) {
            const latest = task.feedbacks[task.feedbacks.length - 1];

            if (latest.sender_type === 'admin') {
                // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync with server props
                showToast(
                    `New message from Admin: "${latest.message}"`,
                    'info',
                );
            }

            setPrevFeedbacksCount(task.feedbacks.length);
        }

        // Detect new attachments from admin
        if (task.attachments.length > prevAttachmentsCount) {
            const latest = task.attachments[task.attachments.length - 1];

            if (latest.uploaded_by === 'admin') {
                showToast(
                    `Admin uploaded a file: ${latest.file_name}`,
                    'success',
                );
            }

            setPrevAttachmentsCount(task.attachments.length);
        }

        // Detect status updates from admin
        if (task.status !== prevStatus) {
            showToast(
                `Task status updated to ${task.status.replace('_', ' ').toUpperCase()}`,
                'success',
            );
            setPrevStatus(task.status);
        }
    }, [task]);

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) {
                return;
            }

            router.reload({
                only: ['task', 'auth'],
                // @ts-expect-error -- preserveScroll is accepted at runtime
                preserveScroll: true,
            });
        }, 15000);

        return () => clearInterval(interval);
    }, [task.id, isLoggingOut]);

    const commentForm = useForm({
        message: '',
        image: null as File | null,
    });

    const disapproveForm = useForm({
        message: '',
    });

    const handleLogout = () => {
        setIsLoggingOut(true);
        router.post('/client/logout');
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
                    commentForm.setData('image', file);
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
            commentForm.setData('image', file);
            setImagePreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleCommentSubmit = (e: FormEvent) => {
        e.preventDefault();
        commentForm.post(`/client/tasks/${task.id}/feedbacks`, {
            onSuccess: () => {
                commentForm.reset();
                setImagePreviewUrl(null);
            },
        });
    };

    const handleApprove = () => {
        router.patch(`/client/tasks/${task.id}/status`, {
            status: 'approved',
        });
    };

    const handleDisapproveSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.patch(
            `/client/tasks/${task.id}/status`,
            {
                status: 'in_progress',
                message: disapproveForm.data.message,
            },
            {
                onSuccess: () => {
                    setShowDisapproveInput(false);
                    disapproveForm.reset();
                },
            },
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
                                className="rounded-xl shadow-lg shadow-emerald-500/25"
                            />
                            <div>
                                <h1 className="leading-tight font-bold text-white">
                                    Client Hub
                                </h1>
                                <span className="text-xs font-medium text-emerald-400">
                                    CG Task Flow
                                </span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <Link
                                href="/client/dashboard"
                                className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-600/10 px-4 py-3 text-sm font-semibold text-emerald-400 transition-all"
                            >
                                <CheckSquare className="h-5 w-5" />
                                My Dashboard
                            </Link>
                            <Link
                                href="/client/projects"
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                            >
                                <FolderKanban className="h-5 w-5" />
                                Projects Registry
                            </Link>
                        </nav>
                    </div>

                    <div className="mt-8 border-t border-slate-800 pt-6 md:mt-0">
                        <div className="mb-4 flex items-center gap-3 px-2">
                            <div className="bg-slate-850 text-slate-350 flex h-8 w-8 items-center justify-center rounded-lg font-bold">
                                {auth.client.name.charAt(0)}
                            </div>
                            <div className="truncate">
                                <p className="truncate text-xs font-semibold text-white">
                                    {auth.client.name}
                                </p>
                                <p className="truncate text-[10px] text-slate-500">
                                    {auth.client.company_name}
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
                            href="/client/dashboard"
                            className="mb-3 inline-flex items-center gap-2 text-xs text-slate-500 transition-colors hover:text-slate-300"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Back to Dashboard
                        </Link>

                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <span className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                    Project: {task.project.name}
                                </span>
                                <h2 className="mt-2 text-2xl font-bold text-white">
                                    {task.title}
                                </h2>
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

                                <button
                                    onClick={() => setShowNotifications(true)}
                                    className="text-slate-350 relative inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 transition-all hover:bg-slate-800 hover:text-white"
                                >
                                    <Bell className="h-5 w-5" />
                                    {auth.client.unread_notifications_count >
                                        0 && (
                                        <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[9px] font-extrabold text-white shadow-lg shadow-rose-600/30">
                                            {
                                                auth.client
                                                    .unread_notifications_count
                                            }
                                        </span>
                                    )}
                                </button>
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

                    {/* Task Actions Control Panel */}
                    <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/20 p-6">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <h3 className="text-sm font-bold text-white">
                                    Client Approval Sign-Off
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Approve delivery or request changes once
                                    work materials are reviewed.
                                </p>
                            </div>

                            <div className="flex gap-3">
                                {task.status === 'review' &&
                                    !showDisapproveInput && (
                                        <>
                                            <button
                                                onClick={() =>
                                                    setShowDisapproveInput(true)
                                                }
                                                className="hover:bg-slate-850 flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-semibold text-rose-400 transition-all"
                                            >
                                                <ThumbsDown className="h-3.5 w-3.5" />
                                                Disapprove
                                            </button>
                                            <button
                                                onClick={handleApprove}
                                                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-500/25 transition-all hover:bg-emerald-500"
                                            >
                                                <ThumbsUp className="h-3.5 w-3.5" />
                                                Approve & Sign-Off
                                            </button>
                                        </>
                                    )}
                            </div>
                        </div>

                        {/* Status Messages */}
                        {(task.status === 'todo' ||
                            task.status === 'in_progress') && (
                            <div className="border-slate-850 flex items-center gap-3 rounded-xl border bg-slate-950/40 p-4 text-xs text-slate-400">
                                <Clock className="h-4 w-4 shrink-0 text-indigo-400" />
                                <span>
                                    Admin is currently working on this task.
                                    Once they upload materials and submit it for
                                    review, approval options will become active.
                                </span>
                            </div>
                        )}

                        {task.status === 'approved' && (
                            <div className="flex items-center gap-3 rounded-xl border border-emerald-900/40 bg-emerald-950/20 p-4 text-xs text-emerald-400">
                                <CheckCircle className="h-4 w-4 shrink-0" />
                                <span>
                                    This task has been approved and marked as
                                    completed. Thank you!
                                </span>
                            </div>
                        )}

                        {/* Disapprove Comment Form */}
                        {showDisapproveInput && (
                            <form
                                onSubmit={handleDisapproveSubmit}
                                className="border-slate-850 space-y-3 border-t pt-4"
                            >
                                <div>
                                    <label
                                        className="mb-2 block text-xs font-semibold text-slate-400"
                                        htmlFor="reject-reason"
                                    >
                                        Feedback / Rejection Reason
                                    </label>
                                    <textarea
                                        id="reject-reason"
                                        value={disapproveForm.data.message}
                                        onChange={(e) =>
                                            disapproveForm.setData(
                                                'message',
                                                e.target.value,
                                            )
                                        }
                                        className="placeholder-slate-650 h-20 w-full resize-none rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-rose-500 focus:outline-none"
                                        placeholder="Explain what changes are needed before approval..."
                                        required
                                    />
                                </div>
                                <div className="flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowDisapproveInput(false)
                                        }
                                        className="rounded-xl px-3.5 py-2 text-xs text-slate-400 hover:text-white"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={disapproveForm.processing}
                                        className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-rose-500 disabled:opacity-40"
                                    >
                                        Submit Disapproval
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>

                    {/* Task Description */}
                    <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/10 p-5">
                        <div className="border-slate-850 flex items-center justify-between border-b pb-2">
                            <h3 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                                Description
                            </h3>
                            {!isEditingDescription && (
                                <button
                                    onClick={() =>
                                        setIsEditingDescription(true)
                                    }
                                    className="text-[10px] font-bold text-emerald-400 transition-colors hover:text-emerald-300"
                                >
                                    {task.description
                                        ? 'Edit Description'
                                        : 'Add Description'}
                                </button>
                            )}
                        </div>

                        {isEditingDescription ? (
                            <div className="space-y-3">
                                <RichTextEditor
                                    value={editedDescription}
                                    onChange={setEditedDescription}
                                />
                                <div className="flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsEditingDescription(false);
                                            setEditedDescription(
                                                task.description || '',
                                            );
                                        }}
                                        className="rounded-xl px-3.5 py-2 text-xs text-slate-400 hover:text-white"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSaveDescription}
                                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-emerald-500"
                                    >
                                        Save Changes
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="max-w-none text-xs leading-relaxed text-slate-300">
                                {task.description ? (
                                    isLongDescription ? (
                                        <div className="relative">
                                            <div
                                                className="prose prose-invert prose-xs max-h-[140px] max-w-none overflow-hidden text-slate-300"
                                                dangerouslySetInnerHTML={{
                                                    __html: sanitizeHtml(
                                                        task.description,
                                                    ),
                                                }}
                                            />
                                            <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-16 bg-gradient-to-t from-slate-950 to-transparent" />
                                            <div className="relative z-10 mt-2 flex justify-center">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setShowDescModal(true)
                                                    }
                                                    className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-1.5 text-[10px] font-bold text-emerald-400 shadow-md transition-all hover:border-slate-700 hover:bg-slate-800"
                                                >
                                                    Read More
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div
                                            className="prose prose-invert prose-xs max-w-none text-slate-300"
                                            dangerouslySetInnerHTML={{
                                                __html: sanitizeHtml(
                                                    task.description,
                                                ),
                                            }}
                                        />
                                    )
                                ) : (
                                    <p className="text-slate-500 italic">
                                        No description provided yet.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Content Columns */}
                    <div className="grid gap-6 lg:grid-cols-2">
                        {/* Left Column: Admin Materials / Uploads */}
                        <div className="space-y-6 rounded-3xl border border-slate-800 bg-slate-900/10 p-6">
                            <h3 className="flex items-center gap-2 text-base font-bold text-white">
                                <Paperclip className="h-5 w-5 text-emerald-400" />
                                Admin Review Materials (
                                {task.attachments.length})
                            </h3>
                            <p className="-mt-3 text-xs text-slate-500">
                                Images and demonstration videos submitted by
                                Admin for your approval.
                            </p>

                            {task.attachments.length === 0 ? (
                                <p className="py-12 text-center text-xs text-slate-500">
                                    No files or demo videos uploaded by admin
                                    yet.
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

                                                {/* Image Render */}
                                                {file.file_type === 'image' && (
                                                    <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-slate-800/40 bg-slate-900">
                                                        <img
                                                            src={file.url}
                                                            alt={file.file_name}
                                                            className="max-h-full max-w-full object-contain"
                                                        />
                                                    </div>
                                                )}

                                                {/* Video Render */}
                                                {file.file_type === 'video' && (
                                                    <div className="border-slate-850 relative flex aspect-video items-center justify-center overflow-hidden rounded-lg border bg-slate-900">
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

                        {/* Right Column: Chat/Feedback Logs */}
                        <div className="flex h-[500px] flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/10 p-6">
                            <div>
                                <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
                                    <MessageSquare className="h-5 w-5 text-emerald-400" />
                                    Conversation & Feedback
                                </h3>

                                <div className="max-h-[350px] space-y-4 overflow-y-auto pr-2">
                                    {task.feedbacks.length === 0 ? (
                                        <p className="py-12 text-center text-xs text-slate-500">
                                            No comments posted yet.
                                        </p>
                                    ) : (
                                        task.feedbacks.map((chat) => (
                                            <div
                                                key={chat.id}
                                                className={`flex max-w-[85%] flex-col space-y-1 ${
                                                    chat.sender_type ===
                                                    'client'
                                                        ? 'ml-auto items-end'
                                                        : 'mr-auto items-start'
                                                }`}
                                            >
                                                <span className="text-[10px] font-semibold text-slate-500">
                                                    {chat.sender
                                                        ? chat.sender.name
                                                        : 'System'}
                                                </span>
                                                <div
                                                    className={`rounded-2xl p-3 text-xs leading-relaxed ${
                                                        chat.sender_type ===
                                                        'client'
                                                            ? 'rounded-tr-none bg-emerald-600 text-white'
                                                            : 'border-slate-855 text-slate-305 rounded-tl-none border bg-slate-900'
                                                    }`}
                                                >
                                                    {chat.image_url && (
                                                        <div className="border-slate-850 mb-2.5 flex max-w-[240px] items-center justify-center overflow-hidden rounded-lg border bg-slate-950 transition-opacity hover:opacity-90">
                                                            <img
                                                                src={
                                                                    chat.image_url
                                                                }
                                                                alt="Shared"
                                                                className="max-h-28 max-w-full cursor-zoom-in object-contain"
                                                                onClick={() => {
                                                                    setActiveLightboxImage(
                                                                        chat.image_url ??
                                                                            null,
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
                                                commentForm.setData(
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
                                    onSubmit={handleCommentSubmit}
                                    className="flex gap-2"
                                >
                                    <input
                                        type="file"
                                        ref={feedbackFileInputRef}
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleFileInputChange}
                                    />
                                    <div className="flex flex-1 items-center rounded-xl border border-slate-800 bg-slate-950/80 transition-colors focus-within:border-emerald-500">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                feedbackFileInputRef.current?.click()
                                            }
                                            className="py-2 pr-2 pl-3.5 text-slate-500 transition-colors hover:text-white"
                                            title="Upload image"
                                        >
                                            <PlusCircle className="h-5 w-5" />
                                        </button>
                                        <input
                                            type="text"
                                            value={commentForm.data.message}
                                            onChange={(e) =>
                                                commentForm.setData(
                                                    'message',
                                                    e.target.value,
                                                )
                                            }
                                            onPaste={handlePaste}
                                            className="placeholder-slate-650 w-full bg-transparent px-2 py-2.5 text-xs text-white focus:outline-none"
                                            placeholder="Add feedback (paste screenshot or click +)..."
                                            required={!commentForm.data.image}
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={commentForm.processing}
                                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white transition-colors hover:bg-emerald-500 disabled:opacity-40"
                                    >
                                        <Send className="h-4 w-4" />
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </main>
            </div>

            {/* Toast Notification Container */}
            {toast && (
                <div className="fixed right-6 bottom-6 z-50 max-w-sm rounded-2xl border border-slate-800 bg-slate-900/95 p-4 text-xs font-semibold text-white shadow-2xl backdrop-blur-xl transition-all duration-300">
                    <div className="flex items-center gap-3">
                        <div
                            className={`h-2.5 w-2.5 rounded-full ${toast.type === 'success' ? 'bg-emerald-500' : 'animate-pulse bg-indigo-500'}`}
                        ></div>
                        <p>{toast.message}</p>
                    </div>
                </div>
            )}

            {/* Notifications Drawer */}
            {showNotifications && (
                <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-slate-800 bg-slate-900 p-6 shadow-2xl">
                        <div className="mb-6 flex items-center justify-between border-b border-slate-800 pb-4">
                            <div className="flex items-center gap-2">
                                <Bell className="h-5 w-5 text-emerald-400" />
                                <h3 className="text-lg font-bold text-white">
                                    Workspace Alerts
                                </h3>
                                {auth.client.unread_notifications_count > 0 && (
                                    <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                        {auth.client.unread_notifications_count}{' '}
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

                        {auth.client.notifications.length > 0 && (
                            <div className="mb-4 flex justify-end">
                                <button
                                    onClick={handleMarkAllRead}
                                    className="hover:text-emerald-350 flex items-center gap-1.5 text-xs font-bold text-emerald-400"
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
                                    className={`rounded-xl border p-4 transition-all duration-200 ${
                                        !n.read_at
                                            ? 'border-emerald-900/40 bg-emerald-950/20 hover:border-emerald-800/60'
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
                                                className="shrink-0 text-[10px] font-semibold text-emerald-400 hover:text-white"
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
                                                className="flex cursor-pointer items-center gap-1 text-[10px] font-bold text-emerald-400 hover:text-white"
                                            >
                                                View Task{' '}
                                                <ArrowRight className="h-3 w-3" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {auth.client.notifications.length === 0 && (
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

            {activeLightboxImage && (
                <div
                    className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-md transition-all duration-300"
                    onClick={() => setActiveLightboxImage(null)}
                >
                    {/* Controls Header */}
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

                    {/* Image Viewer Panel */}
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
            {/* Full Description Modal */}
            {showDescModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md transition-all duration-300"
                    onClick={() => setShowDescModal(false)}
                >
                    <div
                        className="border-slate-850 relative w-full max-w-2xl rounded-3xl border bg-slate-900/95 p-6 shadow-2xl backdrop-blur-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
                            <h3 className="text-xs font-bold tracking-wider text-white uppercase">
                                Full Description
                            </h3>
                            <button
                                onClick={() => setShowDescModal(false)}
                                className="text-slate-450 rounded-xl p-1.5 text-slate-400 transition-all hover:bg-rose-950/20 hover:text-rose-400"
                                title="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <div className="max-h-[60vh] scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent overflow-y-auto pr-1.5">
                            <div
                                className="prose prose-invert prose-xs max-w-none text-xs leading-relaxed text-slate-300"
                                dangerouslySetInnerHTML={{
                                    __html: sanitizeHtml(task.description),
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
