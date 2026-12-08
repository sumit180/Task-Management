<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Task;
use App\Models\TaskAttachment;
use App\Models\TaskFeedback;
use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Hash;
use App\Mail\ActivityNotification;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $projects = Project::with('client')->get();
        $tasks = Task::with('project.client')->orderBy('priority', 'asc')->get();

        // Sort by status priority: in_progress first, then review, then todo, then approved, preserving priority
        $statusOrder = [
            'in_progress' => 1,
            'review' => 2,
            'todo' => 3,
            'approved' => 4,
        ];
        $tasks = $tasks->sort(function ($a, $b) use ($statusOrder) {
            $orderA = $statusOrder[$a->status] ?? 5;
            $orderB = $statusOrder[$b->status] ?? 5;
            if ($orderA === $orderB) {
                return $a->priority <=> $b->priority;
            }
            return $orderA <=> $orderB;
        })->values();

        $clients = Client::all();

        // Calculate statistics
        $stats = [
            'total_projects' => $projects->count(),
            'total_clients' => $clients->count(),
            'total_tasks' => $tasks->where('is_hidden', false)->count(),
            'todo_tasks' => $tasks->where('status', 'todo')->where('is_hidden', false)->count(),
            'in_progress_tasks' => $tasks->where('status', 'in_progress')->where('is_hidden', false)->count(),
            'review_tasks' => $tasks->where('status', 'review')->where('is_hidden', false)->count(),
            'approved_tasks' => $tasks->where('status', 'approved')->where('is_hidden', false)->count(),
        ];

        $trashedTasks = Task::onlyTrashed()
            ->with('project.client')
            ->orderBy('deleted_at', 'desc')
            ->get();

        return Inertia::render('admin/dashboard', [
            'projects' => $projects,
            'tasks' => $tasks,
            'trashedTasks' => $trashedTasks,
            'stats' => $stats,
            'clients' => $clients,
        ]);
    }

    // Project store has been migrated to ProjectController

    public function storeTask(Request $request)
    {
        $request->validate([
            'project_id' => ['required', 'exists:projects,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'due_date' => ['nullable', 'date'],
        ]);

        $task = Task::create([
            'project_id' => $request->project_id,
            'title' => $request->title,
            'description' => $request->description,
            'status' => 'todo',
            'due_date' => $request->due_date,
        ]);

        \App\Models\Notification::create([
            'client_id' => $task->project->client_id,
            'title' => 'New Task Assigned',
            'message' => 'Admin added a new task under project "' . $task->project->name . '": "' . $task->title . '".',
            'task_id' => $task->id,
            'project_id' => $task->project_id,
        ]);

        try {
            Mail::to($task->project->client->email)->send(new ActivityNotification(
                'New Task Assigned: ' . $task->title,
                'Admin has added a new task under project "' . $task->project->name . '": "' . $task->title . '". Due Date: ' . ($task->due_date ?: 'N/A'),
                url('/client/tasks/' . $task->id)
            ));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Mail failure on task store: ' . $e->getMessage());
        }

        return back()->with('success', 'Task created successfully.');
    }

    public function showTask(Task $task)
    {
        $task->load(['project.client', 'attachments', 'feedbacks.sender']);

        return Inertia::render('admin/task-show', [
            'task' => $task,
        ]);
    }

    public function updateStatus(Request $request, Task $task)
    {
        $request->validate([
            'status' => ['required', 'in:todo,in_progress,review,approved'],
        ]);

        $oldStatus = $task->status;
        $newStatus = $request->status;

        $task->update([
            'status' => $newStatus,
        ]);

        TaskFeedback::create([
            'task_id' => $task->id,
            'sender_type' => 'admin',
            'sender_id' => Auth::guard('admin')->id(),
            'message' => '⚙️ STATUS UPDATE: Admin changed task status from ' . strtoupper(str_replace('_', ' ', $oldStatus)) . ' to ' . strtoupper(str_replace('_', ' ', $newStatus)) . '.',
        ]);

        \App\Models\Notification::create([
            'client_id' => $task->project->client_id,
            'title' => 'Task Status Updated',
            'message' => 'Admin updated status of task "' . $task->title . '" to ' . strtoupper(str_replace('_', ' ', $newStatus)) . '.',
            'task_id' => $task->id,
            'project_id' => $task->project_id,
        ]);

        try {
            Mail::to($task->project->client->email)->send(new ActivityNotification(
                'Task Status Updated: ' . $task->title,
                'Admin has updated the status of task "' . $task->title . '" to ' . strtoupper(str_replace('_', ' ', $newStatus)) . '.',
                url('/client/tasks/' . $task->id)
            ));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Mail failure on status update: ' . $e->getMessage());
        }

        return back()->with('success', 'Task status updated to ' . strtoupper(str_replace('_', ' ', $newStatus)));
    }

    public function uploadAttachment(Request $request, Task $task)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:jpg,jpeg,png,mp4,mov,avi', 'max:51200'], // max 50MB
        ]);

        $file = $request->file('file');
        $fileName = $file->getClientOriginalName();
        $extension = $file->getClientOriginalExtension();
        
        $fileType = in_array(strtolower($extension), ['mp4', 'mov', 'avi']) ? 'video' : 'image';
        
        // Save file to storage/app/public/attachments
        $path = $file->store('attachments', 'public');

        $attachment = TaskAttachment::create([
            'task_id' => $task->id,
            'file_path' => $path,
            'file_name' => $fileName,
            'file_type' => $fileType,
            'uploaded_by' => 'admin',
        ]);

        \App\Models\Notification::create([
            'client_id' => $task->project->client_id,
            'title' => 'New Attachment Uploaded',
            'message' => 'Admin uploaded a new file: "' . $fileName . '" for task: "' . $task->title . '".',
            'task_id' => $task->id,
            'project_id' => $task->project_id,
        ]);

        try {
            Mail::to($task->project->client->email)->send(new ActivityNotification(
                'New Attachment Uploaded: ' . $task->title,
                'Admin has uploaded a new file "' . $fileName . '" for task "' . $task->title . '".',
                url('/client/tasks/' . $task->id)
            ));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Mail failure on attachment upload: ' . $e->getMessage());
        }

        return back()->with('success', 'Attachment uploaded successfully.');
    }

    public function addFeedback(Request $request, Task $task)
    {
        $request->validate([
            'message' => ['nullable', 'required_without:image', 'string'],
            'image' => ['nullable', 'image', 'max:10240'], // max 10MB
        ]);

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('feedback_images', 'public');
        }

        TaskFeedback::create([
            'task_id' => $task->id,
            'sender_type' => 'admin',
            'sender_id' => Auth::guard('admin')->id(),
            'message' => $request->message ?? '',
            'image_path' => $imagePath,
        ]);

        $notifMsg = 'Admin commented on task: "' . $task->title . '"';
        if ($request->message) {
            $notifMsg .= ' — "' . \Illuminate\Support\Str::limit($request->message, 60) . '"';
        } else {
            $notifMsg .= ' — [Shared an image]';
        }

        \App\Models\Notification::create([
            'client_id' => $task->project->client_id,
            'title' => 'New Comment from Admin',
            'message' => $notifMsg,
            'task_id' => $task->id,
            'project_id' => $task->project_id,
        ]);

        return back()->with('success', 'Feedback comment added.');
    }

    public function markNotificationRead(\App\Models\Notification $notification)
    {
        $notification->update(['read_at' => now()]);
        return back();
    }

    public function markAllNotificationsRead()
    {
        \App\Models\Notification::whereNull('read_at')->update(['read_at' => now()]);
        return back();
    }

    public function changePassword(Request $request)
    {
        $request->validate([
            'current_password' => ['required', 'current_password:admin'],
            'new_password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $admin = Auth::guard('admin')->user();
        
        $admin->update([
            'password' => Hash::make($request->new_password),
        ]);

        return back()->with('success', 'Password changed successfully.');
    }

    public function reorderTasks(Request $request)
    {
        $request->validate([
            'task_ids' => ['required', 'array'],
            'task_ids.*' => ['exists:tasks,id'],
            'status' => ['required', 'in:todo,in_progress,review,approved'],
        ]);

        $status = $request->status;

        foreach ($request->task_ids as $index => $id) {
            $task = Task::find($id);
            $oldStatus = $task->status;

            $task->update([
                'status' => $status,
                'priority' => $index,
            ]);

            // If status changed, log feedback comment, create notification, and send email alert
            if ($oldStatus !== $status) {
                TaskFeedback::create([
                    'task_id' => $task->id,
                    'sender_type' => 'admin',
                    'sender_id' => Auth::guard('admin')->id(),
                    'message' => '⚙️ STATUS UPDATE: Admin changed task status from ' . strtoupper(str_replace('_', ' ', $oldStatus)) . ' to ' . strtoupper(str_replace('_', ' ', $status)) . '.',
                ]);

                \App\Models\Notification::create([
                    'client_id' => $task->project->client_id,
                    'title' => 'Task Status Updated',
                    'message' => 'Admin updated status of task "' . $task->title . '" to ' . strtoupper(str_replace('_', ' ', $status)) . '.',
                    'task_id' => $task->id,
                    'project_id' => $task->project_id,
                ]);

                try {
                    Mail::to($task->project->client->email)->send(new ActivityNotification(
                        'Task Status Updated: ' . $task->title,
                        'Admin has updated the status of task "' . $task->title . '" to ' . strtoupper(str_replace('_', ' ', $status)) . '.',
                        url('/client/tasks/' . $task->id)
                    ));
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::error('Mail failure on reorder status update: ' . $e->getMessage());
                }
            }
        }

        return back()->with('success', 'Tasks reordered successfully.');
    }

    public function hideTask(Task $task)
    {
        $task->update(['is_hidden' => true]);
        return back()->with('success', 'Task hidden successfully.');
    }

    public function restoreTask(Task $task)
    {
        $task->update(['is_hidden' => false]);
        return back()->with('success', 'Task restored successfully.');
    }

    public function updateTask(Request $request, Task $task)
    {
        $request->validate([
            'project_id' => ['required', 'exists:projects,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'due_date' => ['nullable', 'date'],
        ]);

        $task->update([
            'project_id' => $request->project_id,
            'title' => $request->title,
            'description' => $request->description,
            'due_date' => $request->due_date,
        ]);

        return back()->with('success', 'Task updated successfully.');
    }

    public function destroyTask(Task $task)
    {
        $task->delete();
        return back()->with('success', 'Task temporarily deleted successfully.');
    }

    public function restoreDeletedTask($id)
    {
        $task = Task::onlyTrashed()->findOrFail($id);
        $task->restore();
        return back()->with('success', 'Task restored successfully.');
    }
}
