import { sanitizeHtml } from '@/lib/sanitize-html';
import { Head, Link, useForm, router } from '@inertiajs/react';
import CGLogo from '@/components/cg-logo';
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
    UserCog
} from 'lucide-react';
import { FormEvent, useState, useEffect, useRef } from 'react';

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
    const [activeLightboxImage, setActiveLightboxImage] = useState<string | null>(null);
    const [zoomScale, setZoomScale] = useState<number>(1);
    const messageFileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoggingOut || document.hidden) return;
            router.reload({
                only: ['task'],
                // @ts-ignore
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
        if (!items) return;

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
        router.patch(`/employee/tasks/${task.id}/status`, { status }, { preserveScroll: true });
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
                            <CGLogo size={40} className="rounded-xl shadow-lg shadow-amber-500/25" />
                            <div>
                                <h1 className="font-bold text-white leading-tight">Employee Hub</h1>
                                <span className="text-xs text-amber-400 font-medium">CG Task Flow</span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <Link
                                href="/employee/dashboard"
                                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-600/10 text-amber-400 border border-amber-500/20 font-semibold text-sm transition-all"
                            >
                                <CheckSquare className="h-5 w-5" />
                                My Tasks
                            </Link>
                        </nav>
                    </div>

                    <div className="pt-6 border-t border-slate-800 mt-8 md:mt-0">
                        <div className="flex items-center gap-3 mb-4 px-2">
                            <div className="h-8 w-8 rounded-lg bg-slate-800 flex items-center justify-center font-bold text-slate-300">
                                {auth.staff.name.charAt(0)}
                            </div>
                            <div className="truncate">
                                <p className="text-xs font-semibold text-white truncate">{auth.staff.name}</p>
                                <p className="text-[10px] text-slate-500 truncate">Employee</p>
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
                        <Link href="/employee/dashboard" className="inline-flex items-center gap-2 text-xs text-slate-500 hover:text-slate-300 mb-3 transition-colors">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Back to My Tasks
                        </Link>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <span className="text-[10px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-500 uppercase tracking-wider font-semibold">
                                    Project: {task.project.name}
                                </span>
                                <h2 className="text-2xl font-bold text-white mt-2">{task.title}</h2>
                                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                                    <UserCog className="h-3.5 w-3.5" />
                                    Project Manager: {task.project.project_manager ? task.project.project_manager.name : 'N/A'}
                                </p>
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

                    {/* Work Actions Panel */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/20 p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h3 className="text-sm font-bold text-white">Work Progress</h3>
                                <p className="text-xs text-slate-500 mt-0.5">Start working on the task or submit it for review when done.</p>
                            </div>

                            <div className="flex gap-3">
                                {task.status === 'todo' && (
                                    <button
                                        onClick={() => handleStatusChange('in_progress')}
                                        className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25 transition-all flex items-center gap-1.5"
                                    >
                                        <Play className="h-3.5 w-3.5" />
                                        Start Working
                                    </button>
                                )}
                                {task.status === 'in_progress' && (
                                    <button
                                        onClick={() => handleStatusChange('review')}
                                        className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-500/25 transition-all flex items-center gap-1.5"
                                    >
                                        <CheckCircle className="h-3.5 w-3.5" />
                                        Submit for Review
                                    </button>
                                )}
                            </div>
                        </div>

                        {task.status === 'review' && (
                            <div className="flex items-center gap-3 p-4 bg-amber-950/20 border border-amber-900/40 rounded-xl text-xs text-amber-400">
                                <CheckCircle className="h-4 w-4 shrink-0" />
                                <span>Task submitted for review. Your project manager will check the work and update the status.</span>
                            </div>
                        )}

                        {task.status === 'approved' && (
                            <div className="flex items-center gap-3 p-4 bg-emerald-950/20 border border-emerald-900/40 rounded-xl text-xs text-emerald-400">
                                <CheckCircle className="h-4 w-4 shrink-0" />
                                <span>This task has been approved and marked as completed. Great work!</span>
                            </div>
                        )}
                    </div>

                    {/* Task Description */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/10 p-5 space-y-3">
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-800">Description</h3>
                        {task.description ? (
                            <div
                                className="prose prose-invert prose-xs text-xs text-slate-300 max-w-none leading-relaxed"
                                dangerouslySetInnerHTML={{ __html: sanitizeHtml(task.description) }}
                            />
                        ) : (
                            <p className="text-slate-500 italic text-xs">No description provided yet.</p>
                        )}
                    </div>

                    {/* Content Columns */}
                    <div className="grid lg:grid-cols-2 gap-6">

                        {/* Left Column: Attachments */}
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6 space-y-6">
                            <h3 className="text-base font-bold text-white flex items-center gap-2">
                                <Paperclip className="h-5 w-5 text-amber-400" />
                                Task Materials ({task.attachments.length})
                            </h3>

                            {task.attachments.length === 0 ? (
                                <p className="text-xs text-slate-500 text-center py-12">No files uploaded on this task yet.</p>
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

                                            {file.file_type === 'image' && (
                                                <div className="relative overflow-hidden rounded-lg bg-slate-900 border border-slate-800/40 aspect-video flex items-center justify-center">
                                                    <img src={file.url} alt={file.file_name} className="max-h-full max-w-full object-contain" />
                                                </div>
                                            )}

                                            {file.file_type === 'video' && (
                                                <div className="relative overflow-hidden rounded-lg bg-slate-900 border border-slate-800 aspect-video flex items-center justify-center">
                                                    <video src={file.url} controls className="w-full h-full object-contain" />
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Right Column: Manager Conversation */}
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/10 p-6 flex flex-col justify-between h-[500px]">
                            <div>
                                <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
                                    <MessageSquare className="h-5 w-5 text-amber-400" />
                                    Manager Conversation
                                </h3>
                                <p className="text-[10px] text-slate-500 mb-4">Chat with your project manager about this task.</p>

                                <div className="space-y-4 overflow-y-auto max-h-[320px] pr-2">
                                    {task.conversations.length === 0 ? (
                                        <p className="text-xs text-slate-500 text-center py-12">No messages yet. Say hello to your manager!</p>
                                    ) : (
                                        task.conversations.map((chat) => (
                                            <div
                                                key={chat.id}
                                                className={`flex flex-col space-y-1 max-w-[85%] ${
                                                    chat.staff_id === auth.staff.id ? 'ml-auto items-end' : 'mr-auto items-start'
                                                }`}
                                            >
                                                <span className="text-[10px] text-slate-500 font-semibold">
                                                    {chat.sender ? chat.sender.name : 'Staff'}
                                                    {chat.sender?.role === 'project_manager' && ' (Manager)'}
                                                </span>
                                                <div
                                                    className={`p-3 rounded-2xl text-xs leading-relaxed ${
                                                        chat.staff_id === auth.staff.id
                                                            ? 'bg-amber-600 text-white rounded-tr-none'
                                                            : 'bg-slate-900 border border-slate-800 text-slate-300 rounded-tl-none'
                                                    }`}
                                                >
                                                    {chat.image_url && (
                                                        <div className="mb-2.5 max-w-[240px] rounded-lg overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center hover:opacity-90 transition-opacity">
                                                            <img
                                                                src={chat.image_url}
                                                                alt="Shared"
                                                                className="max-h-28 max-w-full object-contain cursor-zoom-in"
                                                                onClick={() => {
                                                                    setActiveLightboxImage(chat.image_url!);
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
                                                messageForm.setData('image', null);
                                                setImagePreviewUrl(null);
                                            }}
                                            className="absolute -top-1.5 -right-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-full p-1 shadow-lg"
                                            title="Remove image"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </div>
                                )}
                                <form onSubmit={handleMessageSubmit} className="flex gap-2">
                                    <input
                                        type="file"
                                        ref={messageFileInputRef}
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleFileInputChange}
                                    />
                                    <div className="flex-1 flex items-center bg-slate-950/80 rounded-xl border border-slate-800 focus-within:border-amber-500 transition-colors">
                                        <button
                                            type="button"
                                            onClick={() => messageFileInputRef.current?.click()}
                                            className="pl-3.5 pr-2 py-2 text-slate-500 hover:text-white transition-colors"
                                            title="Upload image"
                                        >
                                            <PlusCircle className="h-5 w-5" />
                                        </button>
                                        <input
                                            type="text"
                                            value={messageForm.data.message}
                                            onChange={(e) => messageForm.setData('message', e.target.value)}
                                            onPaste={handlePaste}
                                            className="w-full bg-transparent px-2 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none"
                                            placeholder="Message your manager (paste screenshot or click +)..."
                                            required={!messageForm.data.image}
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={messageForm.processing}
                                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-600 text-white hover:bg-amber-500 transition-colors disabled:opacity-40"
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
        </>
    );
}
