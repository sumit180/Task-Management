<?php

namespace App\Http\Controllers\Staff;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Staff;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class ManagerDashboardController extends Controller
{
    public function index()
    {
        $managerId = Auth::guard('staff')->id();

        $projects = Project::where('project_manager_id', $managerId)
            ->with('client')
            ->withCount('tasks')
            ->get();

        $projectIds = $projects->pluck('id');

        $tasks = Task::whereIn('project_id', $projectIds)
            ->where('is_hidden', false)
            ->with(['project', 'assignedStaff'])
            ->orderBy('due_date', 'asc')
            ->get();

        $statusOrder = [
            'in_progress' => 1,
            'review' => 2,
            'todo' => 3,
            'approved' => 4,
        ];
        $tasks = $tasks->sortBy(fn ($task) => $statusOrder[$task->status] ?? 5)->values();

        $employees = Staff::assignableByManager($managerId)
            ->orderBy('name', 'asc')
            ->get();

        $stats = [
            'total_projects' => $projects->count(),
            'total_tasks' => $tasks->count(),
            'todo_tasks' => $tasks->where('status', 'todo')->count(),
            'in_progress_tasks' => $tasks->where('status', 'in_progress')->count(),
            'review_tasks' => $tasks->where('status', 'review')->count(),
            'approved_tasks' => $tasks->where('status', 'approved')->count(),
        ];

        return Inertia::render('staff/manager-dashboard', [
            'projects' => $projects,
            'tasks' => $tasks,
            'employees' => $employees,
            'stats' => $stats,
        ]);
    }

    public function changePassword(Request $request)
    {
        $request->validate([
            'current_password' => ['required', 'current_password:staff'],
            'new_password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        Auth::guard('staff')->user()->update([
            'password' => Hash::make($request->new_password),
        ]);

        return back()->with('success', 'Password changed successfully.');
    }
}
