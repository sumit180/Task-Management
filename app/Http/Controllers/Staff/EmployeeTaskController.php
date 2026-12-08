<?php

namespace App\Http\Controllers\Staff;

use App\Http\Controllers\Controller;
use App\Mail\ActivityNotification;
use App\Models\Task;
use App\Models\TaskConversation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;

class EmployeeTaskController extends Controller
{
    private function authorizeTask(Task $task): void
    {
        if ($task->assigned_staff_id !== Auth::guard('staff')->id()) {
            abort(403, 'Unauthorized.');
        }
    }

    public function show(Task $task)
    {
        $this->authorizeTask($task);

        // Employee sees only the internal conversation — never client feedbacks.
        $task->load(['project.projectManager', 'attachments', 'conversations.sender']);

        return Inertia::render('staff/employee-task-show', [
            'task' => $task,
        ]);
    }

    public function updateStatus(Request $request, Task $task)
    {
        $this->authorizeTask($task);

        $request->validate([
            'status' => ['required', 'in:in_progress,review'],
        ]);

        $task->update(['status' => $request->status]);

        $manager = $task->project->projectManager;
        if ($manager) {
            try {
                Mail::to($manager->email)->send(new ActivityNotification(
                    'Task Status Updated: ' . $task->title,
                    'Employee "' . Auth::guard('staff')->user()->name . '" moved task "' . $task->title . '" to ' . str_replace('_', ' ', $request->status) . '.',
                    url('/manager/tasks/' . $task->id)
                ));
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error('Mail failure on employee status update: ' . $e->getMessage());
            }
        }

        return back()->with('success', 'Task status updated.');
    }

    public function addMessage(Request $request, Task $task)
    {
        $this->authorizeTask($task);

        $request->validate([
            'message' => ['nullable', 'required_without:image', 'string'],
            'image' => ['nullable', 'image', 'max:10240'],
        ]);

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('conversation_images', 'public');
        }

        TaskConversation::create([
            'task_id' => $task->id,
            'staff_id' => Auth::guard('staff')->id(),
            'message' => $request->message ?? '',
            'image_path' => $imagePath,
        ]);

        $manager = $task->project->projectManager;
        if ($manager) {
            try {
                Mail::to($manager->email)->send(new ActivityNotification(
                    'New Message on Task: ' . $task->title,
                    'Employee "' . Auth::guard('staff')->user()->name . '" sent a message on task "' . $task->title . '": ' . \Illuminate\Support\Str::limit($request->message ?: '[Shared an image]', 100),
                    url('/manager/tasks/' . $task->id)
                ));
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error('Mail failure on employee conversation: ' . $e->getMessage());
            }
        }

        return back()->with('success', 'Message sent.');
    }
}
