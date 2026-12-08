<?php

namespace App\Http\Controllers\Staff;

use App\Http\Controllers\Controller;
use App\Mail\ActivityNotification;
use App\Models\Project;
use App\Models\Staff;
use App\Models\Task;
use App\Models\TaskConversation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;

class ManagerTaskController extends Controller
{
    private function authorizeTask(Task $task): void
    {
        if ($task->project->project_manager_id !== Auth::guard('staff')->id()) {
            abort(403, 'Unauthorized.');
        }
    }

    public function store(Request $request)
    {
        $managerId = Auth::guard('staff')->id();

        $request->validate([
            'project_id' => ['required', 'exists:projects,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'due_date' => ['nullable', 'date'],
            'priority' => ['nullable', 'string'],
            'assigned_staff_id' => ['nullable', 'exists:staff,id'],
        ]);

        // Ensure project is assigned to this manager
        $project = Project::where('id', $request->project_id)
            ->where('project_manager_id', $managerId)
            ->firstOrFail();

        $task = Task::create([
            'project_id' => $project->id,
            'title' => $request->title,
            'description' => $request->description,
            'status' => 'todo',
            'priority' => $request->priority,
            'due_date' => $request->due_date,
            'assigned_staff_id' => $request->assigned_staff_id,
            'created_by_staff_id' => $managerId,
        ]);

        \App\Models\Notification::create([
            'title' => 'New Task Created by Project Manager',
            'message' => 'Project Manager "' . Auth::guard('staff')->user()->name . '" added a new task: "' . $task->title . '" under project: ' . $project->name,
            'task_id' => $task->id,
            'project_id' => $project->id,
        ]);

        if ($task->assigned_staff_id) {
            $this->notifyEmployeeOfAssignment($task);
        }

        return back()->with('success', 'Task created successfully.');
    }

    public function show(Task $task)
    {
        $this->authorizeTask($task);

        $task->load(['project.client', 'attachments', 'assignedStaff', 'conversations.sender']);

        $employees = Staff::where('role', 'employee')
            ->orderBy('name', 'asc')
            ->get();

        return Inertia::render('staff/manager-task-show', [
            'task' => $task,
            'employees' => $employees,
        ]);
    }

    public function update(Request $request, Task $task)
    {
        $this->authorizeTask($task);

        $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'due_date' => ['nullable', 'date'],
            'priority' => ['nullable', 'string'],
        ]);

        $task->update([
            'title' => $request->title,
            'description' => $request->description,
            'due_date' => $request->due_date,
            'priority' => $request->priority,
        ]);

        return back()->with('success', 'Task updated successfully.');
    }

    public function assignEmployee(Request $request, Task $task)
    {
        $this->authorizeTask($task);

        $request->validate([
            'assigned_staff_id' => ['nullable', 'exists:staff,id'],
        ]);

        if ($request->assigned_staff_id) {
            $employee = Staff::where('id', $request->assigned_staff_id)
                ->where('role', 'employee')
                ->firstOrFail();
        }

        $changed = (int) $request->assigned_staff_id !== (int) $task->assigned_staff_id;

        $task->update([
            'assigned_staff_id' => $request->assigned_staff_id ?: null,
        ]);

        if ($changed && $task->assigned_staff_id) {
            $this->notifyEmployeeOfAssignment($task);
        }

        return back()->with('success', $task->assigned_staff_id ? 'Task assigned successfully.' : 'Task unassigned.');
    }

    public function updateStatus(Request $request, Task $task)
    {
        $this->authorizeTask($task);

        $request->validate([
            'status' => ['required', 'in:todo,in_progress,review,approved'],
        ]);

        $task->update(['status' => $request->status]);

        \App\Models\Notification::create([
            'title' => 'Task Status Updated by Project Manager',
            'message' => 'Project Manager "' . Auth::guard('staff')->user()->name . '" moved task "' . $task->title . '" to ' . str_replace('_', ' ', $request->status) . '.',
            'task_id' => $task->id,
            'project_id' => $task->project_id,
        ]);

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

        if ($task->assignedStaff) {
            try {
                Mail::to($task->assignedStaff->email)->send(new ActivityNotification(
                    'New Message on Task: ' . $task->title,
                    'Project Manager "' . Auth::guard('staff')->user()->name . '" sent a message on task "' . $task->title . '": ' . \Illuminate\Support\Str::limit($request->message ?: '[Shared an image]', 100),
                    url('/employee/tasks/' . $task->id)
                ));
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error('Mail failure on manager conversation: ' . $e->getMessage());
            }
        }

        return back()->with('success', 'Message sent.');
    }

    private function notifyEmployeeOfAssignment(Task $task): void
    {
        $employee = $task->assignedStaff;
        if (! $employee) {
            return;
        }

        try {
            Mail::to($employee->email)->send(new ActivityNotification(
                'New Task Assigned: ' . $task->title,
                'Project Manager "' . Auth::guard('staff')->user()->name . '" assigned you the task "' . $task->title . '" under project: ' . $task->project->name . '. Description: ' . ($task->description ?: 'N/A'),
                url('/employee/tasks/' . $task->id)
            ));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Mail failure on task assignment: ' . $e->getMessage());
        }
    }
}
