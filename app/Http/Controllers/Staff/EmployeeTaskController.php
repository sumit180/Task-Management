<?php

namespace App\Http\Controllers\Staff;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Models\TaskConversation;
use App\Support\Notify;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;

class EmployeeTaskController extends Controller
{
    private function authorizeTask(Task $task): void
    {
        if ((int) $task->assigned_staff_id !== (int) Auth::guard('staff')->id()) {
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

        if ($task->status === 'approved') {
            return back()->with('error', 'Approved tasks cannot be modified.');
        }

        $allowedTransitions = [
            'todo' => ['in_progress'],
            'in_progress' => ['review'],
        ];

        if (! in_array($request->status, $allowedTransitions[$task->status] ?? [], true)) {
            return back()->with('error', 'This status change is not allowed for the current task state.');
        }

        $task->update(['status' => $request->status]);

        $manager = $task->project?->projectManager;
        if ($manager) {
            Notify::mail($manager->email, 'Task Status Updated: '.$task->title,
                'Employee "'.Auth::guard('staff')->user()->name.'" moved task "'.$task->title.'" to '.str_replace('_', ' ', $request->status).'.',
                url('/manager/tasks/'.$task->id));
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
            $imagePath = $request->file('image')->store('conversation_images', 'local');
        }

        TaskConversation::create([
            'task_id' => $task->id,
            'staff_id' => Auth::guard('staff')->id(),
            'message' => $request->message ?? '',
            'image_path' => $imagePath,
        ]);

        $manager = $task->project?->projectManager;
        if ($manager) {
            Notify::mail($manager->email, 'New Message on Task: '.$task->title,
                'Employee "'.Auth::guard('staff')->user()->name.'" sent a message on task "'.$task->title.'": '.Str::limit($request->message ?: '[Shared an image]', 100),
                url('/manager/tasks/'.$task->id));
        }

        return back()->with('success', 'Message sent.');
    }
}
