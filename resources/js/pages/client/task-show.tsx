import { sanitizeHtml } from '@/lib/sanitize-html';
import { Head, Link, useForm, router } from '@inertiajs/react';
import CGLogo from '@/components/cg-logo';
import RichTextEditor from '@/components/rich-text-editor';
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
    Calendar,
    Clock,
    XCircle,
    CheckCircle,
    Bell,
    Check,
    ArrowRight,
    X,
    ZoomIn,
    ZoomOut,
    PlusCircle
} from 'lucide-react';
import { FormEvent, useState, useEffect, useRef } from 'react';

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
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
    const [activeLightboxImage, setActiveLightboxImage] = useState<string | null>(null);
    const [zoomScale, setZoomScale] = useState<number>(1);
    const [showNotifications, setShowNotifications] = useState(false);
    const feedbackFileInputRef = useRef<HTMLInputElement>(null);
    const [prevFeedbacksCount, setPrevFeedbacksCount] = useState(task.feedbacks.length);
    const [prevAttachmentsCount, setPrevAttachmentsCount] = useState(task.attachments.length);
    const [prevStatus, setPrevStatus] = useState(task.status);

    const [isEditingDescription, setIsEditingDescription] = useState(false);
    const [editedDescription, setEditedDescription] = useState(task.description || '');
    const [showDescModal, setShowDescModal] = useState(false);

    const isLongDescription = task.description && task.description.replace(/<[^>]*>/g, '').length > 250;

    useEffect(() => {
        setEditedDescription(task.description || '');
    }, [task.description]);

    const handleSaveDescription = () => {
        router.put(`/client/tasks/${task.id}`, {
            description: editedDescription,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setIsEditingDescription(false);
            }
        });
    };

    const showToast = (message: string, type: 'success' | 'info' = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    const handleMarkRead = (id: number) => {
        router.post(`/client/notifications/${id}/read`, {}, {
            preserveScroll: true,
        });
    };

    const handleNotificationClick = (notificationId: number, taskId?: number | null) => {
        setShowNotifications(false);
        router.post(`/client/notifications/${notificationId}/read`, {}, {
            preserveScroll: true,
            onSuccess: () => {
                if (taskId) {
                    router.visit(`/client/tasks/${taskId}`);
                }
            }
        });
    };

    const handleMarkAllRead = () => {
        router.post('/client/notifications/read-all', {}, {
            preserveScroll: true,
        });
    };

    useEffect(() => {
        // Detect new comments from admin
        if (task.feedbacks.length > prevFeedbacksCount) {
            const latest = task.feedbacks[task.feedbacks.length - 1];
            if (latest.sender_type === 'admin') {
                showToast(`New message from Admin: "${latest.message}"`, 'info');
            }
            setPrevFeedbacksCount(task.feedbacks.length);
        }

        // Detect new attachments from admin
        if (task.attachments.length > prevAttachmentsCount) {
            const latest = task.attachments[task.attachments.length - 1];
            if (latest.uploaded_by === 'admin') {
                showToast(`Admin uploaded a file: ${latest.file_name}`, 'success');
            }
            setPrevAttachmentsCount(task.attachments.length);
        }

        // Detect status updates from admin
        if (task.status !== prevStatus) {
            showToast(`Task status updated to ${task.status.replace('_', ' ').toUpperCase()}`, 'success');
            setPrevStatus(task.status);
        }
    }, [task]);

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) return;
            router.reload({
                only: ['task', 'auth'],
                // @ts-ignore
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
        if (!items) return;
        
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
        router.patch(`/client/tasks/${task.id}/status`, {
            status: 'in_progress',
            message: disapproveForm.data.message,
        }, {
            onSuccess: () => {
                setShowDisapproveInput(false);
                disapproveForm.reset();
            }
        });
    };

    const getStatusColor = (status: Task['status']) => {
        switch (status) {
            case 'todo': return 'bg-slate-800 text-slate-300 border-slate-700';
            case 'in_progress': return 'bg-indigo-950 text-indigo-300 border-indigo-900';
            case 'review': return 'bg-amber-950 text-amber-300 border-amber-900';
            case 'approved': return 'bg-emerald-950 text-emerald-300 border-emerald-900';
        }
    };

    return (
        <>
            <Head title={`Task Details: ${task.title}`} />
            <div className="min-h-screen bg-slate-950 font-sans text-slate-100 flex flex-col md:flex-row">
                
                {/* Left Sidebar */}
                <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/40 backdrop-blur-xl p-6 flex flex-col justify-between shrink-0">
                    <div className="space-y-8">
                        <div className="flex items-center gap-3">
                            <CGLogo size={40} className="rounded-xl shadow-lg shadow-emerald-500/25" />
                            <div>
                                <h1 className="font-bold text-white leading-tight">Client Hub</h1>
                                <span className="text-xs text-emerald-400 font-medium">CG Task Flow</span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <Link 
                                href="/client/dashboard" 
                                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 font-semibold text-sm transition-all"
                            >
                                <CheckSquare className="h-5 w-5" />
                                My Dashboard
                            </Link>
                            <Link 
                                href="/client/projects" 
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition-all text-sm"
                            >
                                <FolderKanban className="h-5 w-5" />
                                Projects Registry
                            </Link>
                        </nav>
                    </div>

                    <div className="pt-6 border-t border-slate-800 mt-8 md:mt-0">
                        <div className="flex items-center gap-3 mb-4 px-2">
                            <div className="h-8 w-8 rounded-lg bg-slate-850 flex items-center justify-center font-bold text-slate-350">
                                {auth.client.name.charAt(0)}
                            </div>
                            <div className="truncate">
                                <p className="text-xs font-semibold text-white truncate">{auth.client.name}</p>
                                <p className="text-[10px] text-slate-500 truncate">{auth.client.company_name}</p>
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
                <main className="flex-1 p-6 md:p-10 overflow-y-auto space-y-6">
                    
                    {/* Header */}
                    <div>
                        <Link href="/client/dashboard" className="inline-flex items-center gap-2 text-xs text-slate-500 hover:text-slate-300 mb-3 transition-colors">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Back to Dashboard
                        </Link>
                        
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <span className="text-[10px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-500 uppercase tracking-wider font-semibold">
                                    Project: {task.project.name}
                                </span>
                                <h2 className="text-2xl font-bold text-white mt-2">{task.title}</h2>
                            </div>

                            <div className="flex items-center gap-4">
                                {task.due_date && (
                                    <div className="text-left sm:text-right">
                                        <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Deadline</span>
                                        <span className="text-xs text-slate-300">{task.due_date}</span>
                                    </div>
                                )}
                                <span className={`text-xs font-bold border rounded-full px-3 py-1 ${getStatusColor(task.status)}`}>
                                    {task.status.replace('_', ' ').toUpperCase()}
                                </span>

                                <button
                                    onClick={() => setShowNotifications(true)}
                                    className="inline-flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 h-[42px] w-[42px] text-slate-350 hover:text-white relative transition-all shrink-0"
                                >
                                    <Bell className="h-5 w-5" />
                                    {auth.client.unread_notifications_count > 0 && (
                                        <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-extrabold h-5 min-w-5 px-1.5 flex items-center justify-center rounded-full shadow-lg shadow-rose-600/30">
                                            {auth.client.unread_notifications_count}
                                        </span>
                                    )}
                                </button>
                            </div>
                        </div>

                        {flash.success && (
                            <div className="mt-4 flex items-center gap-3 bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 px-4 py-3 rounded-xl text-sm">
                                <CheckSquare className="h-5 w-5 shrink-0" />
                                <span>{flash.success}</span>
                            </div>
                        )}
                        {flash.error && (
                            <div className="mt-4 flex items-center gap-3 bg-rose-950/40 border border-rose-900/60 text-rose-400 px-4 py-3 rounded-xl text-sm">
                                <XCircle className="h-5 w-5 shrink-0" />
                                <span>{flash.error}</span>
                            </div>
                        )}
                    </div>

                    {/* Task Actions Control Panel */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/20 p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h3 className="text-sm font-bold text-white">Client Approval Sign-Off</h3>
                                <p className="text-xs text-slate-500 mt-0.5">Approve delivery or request changes once work materials are reviewed.</p>
                            </div>

                            <div className="flex gap-3">
                                {task.status === 'review' && !showDisapproveInput && (
                                    <>
                                        <button
                                            onClick={() => setShowDisapproveInput(true)}
                                            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-800 hover:bg-slate-850 text-rose-400 transition-all flex items-center gap-1.5"
                                        >
                                            <ThumbsDown className="h-3.5 w-3.5" />
                                            Disapprove
                                        </button>
                                        <button
                                            onClick={handleApprove}
                                            className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 transition-all flex items-center gap-1.5"
                                        >
                                            <ThumbsUp className="h-3.5 w-3.5" />
                                            Approve & Sign-Off
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Status Messages */}
                        {(task.status === 'todo' || task.status === 'in_progress') && (
                            <div className="flex items-center gap-3 p-4 bg-slate-950/40 border border-slate-850 rounded-xl text-xs text-slate-400">
                                <Clock className="h-4 w-4 text-indigo-400 shrink-0" />
                                <span>Admin is currently working on this task. Once they upload materials and submit it for review, approval options will become active.</span>
                            </div>
                        )}

                        {task.status === 'approved' && (
                            <div className="flex items-center gap-3 p-4 bg-emerald-950/20 border border-emerald-900/40 rounded-xl text-xs text-emerald-400">
                                <CheckCircle className="h-4 w-4 shrink-0" />
                                <span>This task has been approved and marked as completed. Thank you!</span>
                            </div>
                        )}

                        {/* Disapprove Comment Form */}
                        {showDisapproveInput && (
                            <form onSubmit={handleDisapproveSubmit} className="pt-4 border-t border-slate-850 space-y-3">
                                <div>
                                    <label className="block text-xs text-slate-400 font-semibold mb-2" htmlFor="reject-reason">
                                        Feedback / Rejection Reason
                                    </label>
                                    <textarea
                                        id="reject-reason"
                                        value={disapproveForm.data.message}
                                        onChange={(e) => disapproveForm.setData('message', e.target.value)}
                                        className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 px-3.5 text-xs text-white placeholder-slate-650 focus:border-rose-500 focus:outline-none h-20 resize-none"
                                        placeholder="Explain what changes are needed before approval..."
                                        required
                                    />
                                </div>
                                <div className="flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowDisapproveInput(false)}
                                        className="px-3.5 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={disapproveForm.processing}
                                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-all disabled:opacity-40"
                                    >
                                        Submit Disapproval
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>

                    {/* Task Description */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/10 p-5 space-y-3">
                        <div className="flex justify-between items-center pb-2 border-b border-slate-850">
                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Description</h3>
                            {!isEditingDescription && (
                                <button
                                    onClick={() => setIsEditingDescription(true)}
                                    className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
                                >
                                    {task.description ? 'Edit Description' : 'Add Description'}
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
                                            setEditedDescription(task.description || '');
                                        }}
                                        className="px-3.5 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSaveDescription}
                                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-all"
                                    >
                                        Save Changes
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="text-xs text-slate-300 leading-relaxed max-w-none">
                                {task.description ? (
                                    isLongDescription ? (
                                        <div className="relative">
                                            <div 
                                                className="prose prose-invert prose-xs text-slate-300 max-w-none max-h-[140px] overflow-hidden" 
                                                dangerouslySetInnerHTML={{ __html: sanitizeHtml(task.description) }} 
                                            />
                                            <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none" />
                                            <div className="flex justify-center mt-2 relative z-10">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowDescModal(true)}
                                                    className="px-4 py-1.5 rounded-lg text-[10px] font-bold bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 hover:border-slate-700 transition-all shadow-md"
                                                >
                                                    Read More
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div 
                                            className="prose prose-invert prose-xs text-slate-300 max-w-none" 
                                            dangerouslySetInnerHTML={{ __html: sanitizeHtml(task.description) }} 
                                        />
                                    )
                                ) : (
                                    <p className="text-slate-500 italic">No description provided yet.</p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Content Columns */}
                    <div className="grid lg:grid-cols-2 gap-6">
                        
                        {/* Left Column: Admin Materials / Uploads */}
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6 space-y-6">
                            <h3 className="text-base font-bold text-white flex items-center gap-2">
                                <Paperclip className="h-5 w-5 text-emerald-400" />
                                Admin Review Materials ({task.attachments.length})
                            </h3>
                            <p className="text-xs text-slate-500 -mt-3">Images and demonstration videos submitted by Admin for your approval.</p>

                            {task.attachments.length === 0 ? (
                                <p className="text-xs text-slate-500 text-center py-12">No files or demo videos uploaded by admin yet.</p>
                            ) : (
                                <div className="space-y-6">
                                    {[...task.attachments].reverse().map((file) => (
                                        <div key={file.id} className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-mono text-slate-500 truncate max-w-[200px]" title={file.file_name}>
                                                    {file.file_name}
                                                </span>
                                                <span className="text-[9px] uppercase tracking-wider bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-400 font-semibold">
                                                    Uploaded by {file.uploaded_by}
                                                </span>
                                            </div>

                                            {/* Image Render */}
                                            {file.file_type === 'image' && (
                                                <div className="relative overflow-hidden rounded-lg bg-slate-900 border border-slate-800/40 aspect-video flex items-center justify-center">
                                                    <img src={file.url} alt={file.file_name} className="max-h-full max-w-full object-contain" />
                                                </div>
                                            )}

                                            {/* Video Render */}
                                            {file.file_type === 'video' && (
                                                <div className="relative overflow-hidden rounded-lg bg-slate-900 border border-slate-850 aspect-video flex items-center justify-center">
                                                    <video src={file.url} controls className="w-full h-full object-contain" />
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Right Column: Chat/Feedback Logs */}
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6 flex flex-col justify-between h-[500px]">
                            <div>
                                <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                                    <MessageSquare className="h-5 w-5 text-emerald-400" />
                                    Conversation & Feedback
                                </h3>

                                <div className="space-y-4 overflow-y-auto max-h-[350px] pr-2">
                                    {task.feedbacks.length === 0 ? (
                                        <p className="text-xs text-slate-500 text-center py-12">No comments posted yet.</p>
                                    ) : (
                                        task.feedbacks.map((chat) => (
                                            <div 
                                                key={chat.id} 
                                                className={`flex flex-col space-y-1 max-w-[85%] ${
                                                    chat.sender_type === 'client' ? 'ml-auto items-end' : 'mr-auto items-start'
                                                }`}
                                            >
                                                <span className="text-[10px] text-slate-500 font-semibold">{chat.sender ? chat.sender.name : 'System'}</span>
                                                <div 
                                                    className={`p-3 rounded-2xl text-xs leading-relaxed ${
                                                        chat.sender_type === 'client' 
                                                            ? 'bg-emerald-600 text-white rounded-tr-none' 
                                                            : 'bg-slate-900 border border-slate-855 text-slate-305 rounded-tl-none'
                                                    }`}
                                                >
                                                    {chat.image_url && (
                                                        <div className="mb-2.5 max-w-[240px] rounded-lg overflow-hidden border border-slate-850 bg-slate-950 flex items-center justify-center hover:opacity-90 transition-opacity">
                                                            <img 
                                                                src={chat.image_url} 
                                                                alt="Shared" 
                                                                className="max-h-28 max-w-full object-contain cursor-zoom-in"
                                                                onClick={() => {
                                                                    setActiveLightboxImage(chat.image_url);
                                                                    setZoomScale(1);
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
                            <div className="pt-4 border-t border-slate-800/60 mt-4">
                                {imagePreviewUrl && (
                                    <div className="mb-2.5 relative inline-block">
                                        <img src={imagePreviewUrl} className="h-20 w-auto rounded-xl border border-slate-800 object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                commentForm.setData('image', null);
                                                setImagePreviewUrl(null);
                                            }}
                                            className="absolute -top-1.5 -right-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-full p-1 shadow-lg"
                                            title="Remove image"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </div>
                                )}
                                <form onSubmit={handleCommentSubmit} className="flex gap-2">
                                    <input 
                                        type="file" 
                                        ref={feedbackFileInputRef} 
                                        className="hidden" 
                                        accept="image/*"
                                        onChange={handleFileInputChange}
                                    />
                                    <div className="flex-1 flex items-center bg-slate-950/80 rounded-xl border border-slate-800 focus-within:border-emerald-500 transition-colors">
                                        <button
                                            type="button"
                                            onClick={() => feedbackFileInputRef.current?.click()}
                                            className="pl-3.5 pr-2 py-2 text-slate-500 hover:text-white transition-colors"
                                            title="Upload image"
                                        >
                                            <PlusCircle className="h-5 w-5" />
                                        </button>
                                        <input
                                            type="text"
                                            value={commentForm.data.message}
                                            onChange={(e) => commentForm.setData('message', e.target.value)}
                                            onPaste={handlePaste}
                                            className="w-full bg-transparent px-2 py-2.5 text-xs text-white placeholder-slate-650 focus:outline-none"
                                            placeholder="Add feedback (paste screenshot or click +)..."
                                            required={!commentForm.data.image}
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={commentForm.processing}
                                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 transition-colors disabled:opacity-40"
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
                <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-2xl border border-slate-800 bg-slate-900/95 p-4 text-xs font-semibold text-white shadow-2xl backdrop-blur-xl transition-all duration-300">
                    <div className="flex items-center gap-3">
                        <div className={`h-2.5 w-2.5 rounded-full ${toast.type === 'success' ? 'bg-emerald-500' : 'bg-indigo-500 animate-pulse'}`}></div>
                        <p>{toast.message}</p>
                    </div>
                </div>
            )}

            {/* Notifications Drawer */}
            {showNotifications && (
                <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
                    <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 p-6 flex flex-col h-full shadow-2xl overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
                            <div className="flex items-center gap-2">
                                <Bell className="h-5 w-5 text-emerald-400" />
                                <h3 className="text-lg font-bold text-white">Workspace Alerts</h3>
                                {auth.client.unread_notifications_count > 0 && (
                                    <span className="bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                                        {auth.client.unread_notifications_count} New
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

                        {auth.client.notifications.length > 0 && (
                            <div className="mb-4 flex justify-end">
                                <button 
                                    onClick={handleMarkAllRead}
                                    className="text-xs font-bold text-emerald-400 hover:text-emerald-350 flex items-center gap-1.5"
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
                                    className={`p-4 rounded-xl border transition-all duration-200 ${
                                        !n.read_at 
                                            ? 'bg-emerald-950/20 border-emerald-900/40 hover:border-emerald-800/60' 
                                            : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700/80'
                                    }`}
                                >
                                    <div className="flex justify-between items-start gap-2 mb-1.5">
                                        <h4 className="font-bold text-xs text-white leading-tight">{n.title}</h4>
                                        {!n.read_at && (
                                            <button 
                                                onClick={() => handleMarkRead(n.id)}
                                                className="text-[10px] font-semibold text-emerald-400 hover:text-white shrink-0"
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
                                                className="text-[10px] font-bold text-emerald-400 hover:text-white flex items-center gap-1 cursor-pointer"
                                            >
                                                View Task <ArrowRight className="h-3 w-3" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {auth.client.notifications.length === 0 && (
                                <div className="text-center py-12 text-slate-500">
                                    <Bell className="h-8 w-8 text-slate-850 mx-auto mb-2" />
                                    <p className="text-xs">No notifications yet.</p>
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
                        className="absolute top-4 right-4 flex items-center gap-3 bg-slate-900/80 border border-slate-800 p-2 rounded-2xl backdrop-blur-xl z-50"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setZoomScale(prev => Math.max(0.5, prev - 0.25))}
                            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                            title="Zoom Out"
                        >
                            <ZoomOut className="h-5 w-5" />
                        </button>
                        <span className="text-xs font-mono font-bold text-slate-400 select-none min-w-[40px] text-center">
                            {Math.round(zoomScale * 100)}%
                        </span>
                        <button
                            onClick={() => setZoomScale(prev => Math.min(3, prev + 0.25))}
                            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                            title="Zoom In"
                        >
                            <ZoomIn className="h-5 w-5" />
                        </button>
                        <div className="h-5 w-[1px] bg-slate-800 mx-1"></div>
                        <button
                            onClick={() => setActiveLightboxImage(null)}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 transition-all"
                            title="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Image Viewer Panel */}
                    <div 
                        className="w-full h-full flex items-center justify-center overflow-auto"
                        onClick={() => setActiveLightboxImage(null)}
                    >
                        <img 
                            src={activeLightboxImage} 
                            alt="Preview" 
                            className="max-w-full max-h-full object-contain rounded-lg transition-transform duration-200 select-none shadow-2xl"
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
                        className="w-full max-w-2xl rounded-3xl border border-slate-850 bg-slate-900/95 p-6 shadow-2xl relative backdrop-blur-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
                            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Full Description</h3>
                            <button
                                onClick={() => setShowDescModal(false)}
                                className="p-1.5 rounded-xl text-slate-450 text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 transition-all"
                                title="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <div className="max-h-[60vh] overflow-y-auto pr-1.5 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                            <div 
                                className="prose prose-invert prose-xs text-xs text-slate-300 max-w-none leading-relaxed"
                                dangerouslySetInnerHTML={{ __html: sanitizeHtml(task.description) }}
                            />
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
