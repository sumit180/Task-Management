import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    FolderKanban,
    Users,
    LogOut,
    ArrowLeft,
    Paperclip,
    MessageSquare,
    CheckSquare,
    Send,
    UploadCloud,
    Bell,
    Check,
    ArrowRight,
    X,
    ZoomIn,
    ZoomOut,
    PlusCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useRef, useEffect, useState } from 'react';
import CGLogo from '@/components/cg-logo';
import RichTextEditor from '@/components/rich-text-editor';
import { sanitizeHtml } from '@/lib/sanitize-html';

interface Client {
    id: number;
    name: string;
    company_name: string;
}

interface Project {
    id: number;
    name: string;
    client: Client;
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

interface AdminNotification {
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

export default function AdminTaskShow({ task, auth, flash }: TaskShowProps) {
    const fileInput = useRef<HTMLInputElement>(null);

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
    const feedbackFileInputRef = useRef<HTMLInputElement>(null);
    const [showNotifications, setShowNotifications] = useState(false);
    const [prevFeedbacksCount, setPrevFeedbacksCount] = useState(
        task.feedbacks.length,
    );
    const [prevAttachmentsCount, setPrevAttachmentsCount] = useState(
        task.attachments.length,
    );
    const [prevStatus, setPrevStatus] = useState(task.status);
    const [showDescModal, setShowDescModal] = useState(false);

    const [isEditingDescription, setIsEditingDescription] = useState(false);
    const [editedDescription, setEditedDescription] = useState(
        task.description || '',
    );

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync with server props
        setEditedDescription(task.description || '');
    }, [task.description]);

    const handleSaveDescription = () => {
        router.put(
            `/admin/tasks/${task.id}`,
            {
                project_id: task.project.id,
                title: task.title,
                description: editedDescription,
                due_date: task.due_date,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsEditingDescription(false);
                },
            },
        );
    };

    const isLongDescription =
        task.description &&
        task.description.replace(/<[^>]*>/g, '').length > 250;

    const showToast = (message: string, type: 'success' | 'info' = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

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

    useEffect(() => {
        // Detect new comments from client
        if (task.feedbacks.length > prevFeedbacksCount) {
            const latest = task.feedbacks[task.feedbacks.length - 1];

            if (latest.sender_type === 'client') {
                // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync with server props
                showToast(
                    `New feedback from client: "${latest.message}"`,
                    'info',
                );
            }

            setPrevFeedbacksCount(task.feedbacks.length);
        }

        // Detect new attachments from client
        if (task.attachments.length > prevAttachmentsCount) {
            const latest = task.attachments[task.attachments.length - 1];

            if (latest.uploaded_by === 'client') {
                showToast(
                    `Client uploaded a file: ${latest.file_name}`,
                    'success',
                );
            }

            setPrevAttachmentsCount(task.attachments.length);
        }

        // Detect status updates from client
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

    const fileForm = useForm({
        file: null as File | null,
    });

    const handleLogout = () => {
        setIsLoggingOut(true);
        router.post('/admin/logout');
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
        commentForm.post(`/admin/tasks/${task.id}/feedbacks`, {
            onSuccess: () => {
                commentForm.reset();
                setImagePreviewUrl(null);
            },
        });
    };

    const handleFileSubmit = (e: FormEvent) => {
        e.preventDefault();

        if (!fileForm.data.file) {
            return;
        }

        fileForm.post(`/admin/tasks/${task.id}/attachments`, {
            onSuccess: () => {
                fileForm.reset();

                if (fileInput.current) {
                    fileInput.current.value = '';
                }
            },
        });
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
            <Head title={`Review Task: ${task.title}`} />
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
                                className="text-slate-450 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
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
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                            >
                                <Users className="h-5 w-5" />
                                Team Staff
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
                <main className="flex-1 space-y-6 overflow-y-auto p-6 md:p-10">
                    {/* Header */}
                    <div>
                        <Link
                            href="/admin/dashboard"
                            className="mb-3 inline-flex items-center gap-2 text-xs text-slate-500 transition-colors hover:text-slate-300"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Back to Task Tracker
                        </Link>

                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <span className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                    Project: {task.project.name}
                                </span>
                                <h2 className="mt-2 text-2xl font-bold text-white">
                                    {task.title}
                                </h2>
                                <p className="mt-0.5 text-xs text-indigo-400">
                                    Client: {task.project.client.name} (
                                    {task.project.client.company_name})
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

                                <button
                                    onClick={() => setShowNotifications(true)}
                                    className="text-slate-350 relative inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 transition-all hover:bg-slate-800 hover:text-white"
                                >
                                    <Bell className="h-5 w-5" />
                                    {auth.admin.unread_notifications_count >
                                        0 && (
                                        <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[9px] font-extrabold text-white shadow-lg shadow-rose-600/30">
                                            {
                                                auth.admin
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
                    </div>

                    {/* Status update bar */}
                    {task.status !== 'approved' && (
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/20 p-5">
                            <div>
                                <h3 className="text-sm font-bold text-white">
                                    Change Work Status
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Move task stage or submit to client for
                                    approval.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={() =>
                                        router.patch(
                                            `/admin/tasks/${task.id}/status`,
                                            { status: 'todo' },
                                        )
                                    }
                                    className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-all ${
                                        task.status === 'todo'
                                            ? 'border-slate-700 bg-slate-800 text-slate-200'
                                            : 'border-slate-850 bg-transparent text-slate-400 hover:bg-slate-900'
                                    }`}
                                >
                                    TO DO
                                </button>
                                <button
                                    onClick={() =>
                                        router.patch(
                                            `/admin/tasks/${task.id}/status`,
                                            { status: 'in_progress' },
                                        )
                                    }
                                    className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-all ${
                                        task.status === 'in_progress'
                                            ? 'border-indigo-900 bg-indigo-950 text-indigo-300'
                                            : 'border-slate-850 bg-transparent text-slate-400 hover:bg-slate-900'
                                    }`}
                                >
                                    IN PROGRESS
                                </button>
                                <button
                                    onClick={() =>
                                        router.patch(
                                            `/admin/tasks/${task.id}/status`,
                                            { status: 'review' },
                                        )
                                    }
                                    className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-all ${
                                        task.status === 'review'
                                            ? 'border-amber-900 bg-amber-950 text-amber-300'
                                            : 'border-slate-850 bg-transparent text-slate-400 hover:bg-slate-900'
                                    }`}
                                >
                                    SUBMIT FOR REVIEW
                                </button>
                            </div>
                        </div>
                    )}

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
                                    className="text-[10px] font-bold text-violet-400 transition-colors hover:text-violet-300"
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
                                        className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-violet-500"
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
                                                    className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-1.5 text-[10px] font-bold text-violet-400 shadow-md transition-all hover:border-slate-700 hover:bg-slate-800"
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
                        {/* Left Column: Media Upload & Assets */}
                        <div className="space-y-6">
                            {/* Upload Panel */}
                            <div className="rounded-3xl border border-slate-800 bg-slate-900/20 p-6 backdrop-blur-xl">
                                <h3 className="mb-2 flex items-center gap-2 text-base font-bold text-white">
                                    <UploadCloud className="h-5 w-5 text-violet-400" />
                                    Provide Approval Assets
                                </h3>
                                <p className="mb-6 text-xs text-slate-500">
                                    Upload design files, images, or validation
                                    videos for client reviews.
                                </p>

                                <form
                                    onSubmit={handleFileSubmit}
                                    className="space-y-4"
                                >
                                    <div className="flex w-full items-center justify-center">
                                        <label className="flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-800 bg-slate-950/40 transition-all duration-200 hover:border-violet-500/50 hover:bg-slate-950/80">
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                <Paperclip className="mb-2 h-8 w-8 text-slate-500" />
                                                <p className="text-xs font-semibold text-slate-400">
                                                    {fileForm.data.file
                                                        ? fileForm.data.file
                                                              .name
                                                        : 'Click to select asset'}
                                                </p>
                                                <p className="mt-1 text-[10px] text-slate-600">
                                                    PNG, JPG, MP4, AVI (Max
                                                    50MB)
                                                </p>
                                            </div>
                                            <input
                                                type="file"
                                                ref={fileInput}
                                                className="hidden"
                                                required
                                                onChange={(e) => {
                                                    const files =
                                                        e.target.files;

                                                    if (
                                                        files &&
                                                        files.length > 0
                                                    ) {
                                                        fileForm.setData(
                                                            'file',
                                                            files[0],
                                                        );
                                                    }
                                                }}
                                            />
                                        </label>
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={
                                            fileForm.processing ||
                                            !fileForm.data.file
                                        }
                                        className="inline-flex w-full items-center justify-center rounded-xl bg-violet-600 py-2.5 text-xs font-bold text-white transition-all hover:bg-violet-500 disabled:opacity-40"
                                    >
                                        {fileForm.processing
                                            ? 'Uploading...'
                                            : 'Upload Asset'}
                                    </button>
                                </form>
                            </div>

                            {/* Media List */}
                            <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6">
                                <h3 className="mb-6 flex items-center gap-2 text-base font-bold text-white">
                                    <Paperclip className="h-5 w-5 text-indigo-400" />
                                    Uploaded Attachments (
                                    {task.attachments.length})
                                </h3>

                                {task.attachments.length === 0 ? (
                                    <p className="py-6 text-center text-xs text-slate-500">
                                        No attachments uploaded yet.
                                    </p>
                                ) : (
                                    <div className="space-y-6">
                                        {[...task.attachments]
                                            .reverse()
                                            .map((file) => (
                                                <div
                                                    key={file.id}
                                                    className="space-y-3 rounded-xl border border-slate-800/80 bg-slate-950 p-4"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span
                                                            className="max-w-[200px] truncate font-mono text-[10px] text-slate-500"
                                                            title={
                                                                file.file_name
                                                            }
                                                        >
                                                            {file.file_name}
                                                        </span>
                                                        <span className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
                                                            Uploaded by{' '}
                                                            {file.uploaded_by}
                                                        </span>
                                                    </div>

                                                    {/* Image Render */}
                                                    {file.file_type ===
                                                        'image' && (
                                                        <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-slate-800/40 bg-slate-900">
                                                            <img
                                                                src={file.url}
                                                                alt={
                                                                    file.file_name
                                                                }
                                                                className="max-h-full max-w-full object-contain"
                                                            />
                                                        </div>
                                                    )}

                                                    {/* Video Render */}
                                                    {file.file_type ===
                                                        'video' && (
                                                        <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-slate-800/40 bg-slate-900">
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
                        </div>

                        {/* Right Column: Chat/Feedback Logs */}
                        <div className="flex h-[500px] flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/10 p-6">
                            <div>
                                <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
                                    <MessageSquare className="h-5 w-5 text-indigo-400" />
                                    Feedback & Conversation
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
                                                    chat.sender_type === 'admin'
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
                                                        'admin'
                                                            ? 'rounded-tr-none bg-violet-600 text-white'
                                                            : 'border-slate-855 rounded-tl-none border bg-slate-900 text-slate-300'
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
                                    <div className="flex flex-1 items-center rounded-xl border border-slate-800 bg-slate-950/80 transition-colors focus-within:border-violet-500">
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
                                            className="w-full bg-transparent px-2 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none"
                                            placeholder="Write your feedback (paste screenshot or click +)..."
                                            required={!commentForm.data.image}
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={commentForm.processing}
                                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white transition-colors hover:bg-violet-500 disabled:opacity-40"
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
