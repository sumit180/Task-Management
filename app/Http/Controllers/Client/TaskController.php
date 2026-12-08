<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Task;
use App\Models\TaskAttachment;
use App\Models\TaskFeedback;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use App\Mail\ActivityNotification;
use Inertia\Inertia;

class TaskController extends Controller
{
    public function store(Request $request)
    {
        $clientId = Auth::guard('client')->id();
        
        $request->validate([
            'project_id' => ['required', 'exists:projects,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'due_date' => ['nullable', 'date'],
        ]);

        // Ensure project belongs to current client
        $project = Project::where('id', $request->project_id)
            ->where('client_id', $clientId)
            ->firstOrFail();

        $task = Task::create([
            'project_id' => $project->id,
            'title' => $request->title,
            'description' => $request->description,
            'status' => 'todo',
            'due_date' => $request->due_date,
        ]);

        \App\Models\Notification::create([
            'title' => 'New Task Created by Client',
            'message' => 'Client "' . Auth::guard('client')->user()->name . '" added a new task: "' . $task->title . '" under project: ' . $project->name,
            'task_id' => $task->id,
            'project_id' => $project->id,
        ]);

        try {
            $adminEmails = \App\Models\Admin::pluck('email')->toArray();
            if (!empty($adminEmails)) {
                Mail::to($adminEmails)->send(new ActivityNotification(
                    'Client Created Task: ' . $task->title,
                    'Client "' . Auth::guard('client')->user()->name . '" added a new task: "' . $task->title . '" under project: ' . $project->name . '. Description: ' . ($task->description ?: 'N/A'),
                    url('/admin/tasks/' . $task->id)
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Mail failure on client task store: ' . $e->getMessage());
        }

        return back()->with('success', 'Task created successfully.');
    }

    public function show(Task $task)
    {
        $clientId = Auth::guard('client')->id();
        
        // Ensure task belongs to client's project
        if ($task->project->client_id !== $clientId) {
            abort(403, 'Unauthorized.');
        }

        $task->load(['project', 'attachments', 'feedbacks.sender']);

        return Inertia::render('client/task-show', [
            'task' => $task,
        ]);
    }

    public function updateStatus(Request $request, Task $task)
    {
        $clientId = Auth::guard('client')->id();
        
        if ($task->project->client_id !== $clientId) {
            abort(403, 'Unauthorized.');
        }

        if ($task->status !== 'review') {
            return back()->with('error', 'Status can only be updated when the task is under review.');
        }

        $request->validate([
            'status' => ['required', 'in:approved,in_progress'],
            'message' => ['nullable', 'string'],
        ]);

        $status = $request->status;

        $task->update([
            'status' => $status,
        ]);

        if ($status === 'in_progress') {
            $msg = $request->message ?: 'Task was disapproved by client.';
            TaskFeedback::create([
                'task_id' => $task->id,
                'sender_type' => 'client',
                'sender_id' => $clientId,
                'message' => '❌ DISAPPROVED: ' . $msg,
            ]);

            \App\Models\Notification::create([
                'title' => 'Task Disapproved by Client',
                'message' => 'Client "' . Auth::guard('client')->user()->name . '" DISAPPROVED task: "' . $task->title . '". Reason: ' . $msg,
                'task_id' => $task->id,
                'project_id' => $task->project_id,
            ]);

            try {
                $adminEmails = \App\Models\Admin::pluck('email')->toArray();
                if (!empty($adminEmails)) {
                    Mail::to($adminEmails)->send(new ActivityNotification(
                        'Task Disapproved by Client: ' . $task->title,
                        'Client "' . Auth::guard('client')->user()->name . '" has DISAPPROVED the task "' . $task->title . '". Reason: ' . $msg,
                        url('/admin/tasks/' . $task->id)
                    ));
                }
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error('Mail failure on client task disapproval: ' . $e->getMessage());
            }

            return back()->with('success', 'Task has been disapproved. It is now back in Progress.');
        }

        // approved
        TaskFeedback::create([
            'task_id' => $task->id,
            'sender_type' => 'client',
            'sender_id' => $clientId,
            'message' => '✅ APPROVED: Task approved and signed-off.',
        ]);

        \App\Models\Notification::create([
            'title' => 'Task Approved by Client',
            'message' => 'Client "' . Auth::guard('client')->user()->name . '" APPROVED task: "' . $task->title . '".',
            'task_id' => $task->id,
            'project_id' => $task->project_id,
        ]);

        try {
            $adminEmails = \App\Models\Admin::pluck('email')->toArray();
            if (!empty($adminEmails)) {
                Mail::to($adminEmails)->send(new ActivityNotification(
                    'Task Approved by Client: ' . $task->title,
                    'Client "' . Auth::guard('client')->user()->name . '" has APPROVED and signed-off the task "' . $task->title . '".',
                    url('/admin/tasks/' . $task->id)
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Mail failure on client task approval: ' . $e->getMessage());
        }

        return back()->with('success', 'Task approved successfully.');
    }

    public function addFeedback(Request $request, Task $task)
    {
        $clientId = Auth::guard('client')->id();
        
        if ($task->project->client_id !== $clientId) {
            abort(403, 'Unauthorized.');
        }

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
            'sender_type' => 'client',
            'sender_id' => $clientId,
            'message' => $request->message ?? '',
            'image_path' => $imagePath,
        ]);

        $notifMsg = 'Client "' . Auth::guard('client')->user()->name . '" commented on task: "' . $task->title . '"';
        if ($request->message) {
            $notifMsg .= ' — "' . \Illuminate\Support\Str::limit($request->message, 60) . '"';
        } else {
            $notifMsg .= ' — [Shared an image]';
        }

        \App\Models\Notification::create([
            'title' => 'New Feedback from Client',
            'message' => $notifMsg,
            'task_id' => $task->id,
            'project_id' => $task->project_id,
        ]);

        return back()->with('success', 'Comment added.');
    }

    public function update(Request $request, Task $task)
    {
        $clientId = Auth::guard('client')->id();
        
        if ($task->project->client_id !== $clientId) {
            abort(403, 'Unauthorized.');
        }

        $request->validate([
            'description' => ['nullable', 'string'],
        ]);

        $task->update([
            'description' => $request->description,
        ]);

        \App\Models\Notification::create([
            'title' => 'Task Description Updated by Client',
            'message' => 'Client "' . Auth::guard('client')->user()->name . '" updated the description of task: "' . $task->title . '".',
            'task_id' => $task->id,
            'project_id' => $task->project_id,
        ]);

        return back()->with('success', 'Task description updated successfully.');
    }
}
