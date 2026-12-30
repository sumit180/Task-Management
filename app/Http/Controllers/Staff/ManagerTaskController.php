<?php

namespace App\Http\Controllers\Staff;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Models\Project;
use App\Models\Staff;
use App\Models\Task;
use App\Models\TaskConversation;
use App\Models\TaskFeedback;
use App\Support\HtmlSanitizer;
use App\Support\Notify;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ManagerTaskController extends Controller
{
    private function authorizeTask(Task $task): void
    {
        if ((int) $task->project?->project_manager_id !== (int) Auth::guard('staff')->id()) {
            abort(403, 'Unauthorized.');
        }
    }

    /**
     * Employees this manager may assign work to: their own team, plus
     * employees that have no manager set yet.
     */
    private function assignableEmployees()
    {
        return Staff::assignableByManager((int) Auth::guard('staff')->id())
            ->orderBy('name', 'asc');
    }

    private function assignableEmployeeRule(): array
    {
        return ['nullable', Rule::in($this->assignableEmployees()->pluck('id')->all())];
    }

    public function store(Request $request)
    {
        $managerId = Auth::guard('staff')->id();

        $request->validate([
            'project_id' => ['required', Rule::exists('projects', 'id')->whereNull('deleted_at')],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'due_date' => ['nullable', 'date'],
            'priority' => ['nullable', 'integer', 'min:0'],
            'assigned_staff_id' => $this->assignableEmployeeRule(),
        ]);

        // Ensure project is assigned to this manager
        $project = Project::where('id', $request->project_id)
            ->where('project_manager_id', $managerId)
            ->firstOrFail();

        $task = Task::create([
            'project_id' => $project->id,
            'title' => $request->title,
            'description' => HtmlSanitizer::clean($request->description),
            'status' => 'todo',
            'priority' => (int) ($request->priority ?? 0),
            'due_date' => $request->due_date,
            'assigned_staff_id' => $request->assigned_staff_id,
            'created_by_staff_id' => $managerId,
        ]);

        Notification::create([
            'title' => 'New Task Created by Project Manager',
            'message' => 'Project Manager "'.Auth::guard('staff')->user()->name.'" added a new task: "'.$task->title.'" under project: '.$project->name,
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

        $employees = $this->assignableEmployees()->get();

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
            'priority' => ['nullable', 'integer', 'min:0'],
        ]);

        $task->update([
            'title' => $request->title,
            'description' => HtmlSanitizer::clean($request->description),
            'due_date' => $request->due_date,
            'priority' => (int) ($request->priority ?? $task->priority ?? 0),
        ]);

        return back()->with('success', 'Task updated successfully.');
    }

    public function assignEmployee(Request $request, Task $task)
    {
        $this->authorizeTask($task);

        $request->validate([
            'assigned_staff_id' => $this->assignableEmployeeRule(),
        ]);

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

        // Only the client (or admin) can approve a task; the manager sends it for review.
        $request->validate([
            'status' => ['required', 'in:todo,in_progress,review'],
        ]);

        $oldStatus = $task->status;
        $newStatus = $request->status;
        $managerName = Auth::guard('staff')->user()->name;
        $label = strtoupper(str_replace('_', ' ', $newStatus));

        if ($oldStatus === $newStatus) {
            return back()->with('success', 'Task status unchanged.');
        }

        $task->update(['status' => $newStatus]);

        // Visible in the client's task history, like admin status changes.
        TaskFeedback::create([
            'task_id' => $task->id,
            'sender_type' => 'staff',
            'sender_id' => Auth::guard('staff')->id(),
            'message' => '⚙️ STATUS UPDATE: Project Manager changed task status from '.strtoupper(str_replace('_', ' ', $oldStatus)).' to '.$label.'.',
        ]);

        // Admin notification
        Notification::create([
            'title' => 'Task Status Updated by Project Manager',
            'message' => 'Project Manager "'.$managerName.'" moved task "'.$task->title.'" to '.str_replace('_', ' ', $newStatus).'.',
            'task_id' => $task->id,
            'project_id' => $task->project_id,
        ]);

        // Client notification
        if ($task->project?->client_id) {
            Notification::create([
                'client_id' => $task->project->client_id,
                'title' => 'Task Status Updated',
                'message' => 'Status of task "'.$task->title.'" changed to '.$label.'.',
                'task_id' => $task->id,
                'project_id' => $task->project_id,
            ]);
        }

        if ($newStatus === 'review') {
            Notify::mail($task->project?->client?->email, 'Task Ready for Your Review: '.$task->title,
                'The task "'.$task->title.'" is ready for your review. Please approve it or share feedback.',
                url('/client/tasks/'.$task->id));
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

        if ($task->assignedStaff) {
            Notify::mail($task->assignedStaff->email, 'New Message on Task: '.$task->title,
                'Project Manager "'.Auth::guard('staff')->user()->name.'" sent a message on task "'.$task->title.'": '.Str::limit($request->message ?: '[Shared an image]', 100),
                url('/employee/tasks/'.$task->id));
        }

        return back()->with('success', 'Message sent.');
    }

    private function notifyEmployeeOfAssignment(Task $task): void
    {
        $employee = $task->assignedStaff;
        if (! $employee) {
            return;
        }

        Notify::mail($employee->email, 'New Task Assigned: '.$task->title,
            'Project Manager "'.Auth::guard('staff')->user()->name.'" assigned you the task "'.$task->title.'" under project: '.($task->project?->name ?? 'N/A').'. Description: '.(strip_tags((string) $task->description) ?: 'N/A'),
            url('/employee/tasks/'.$task->id));
    }
}
