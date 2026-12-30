<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $clientId = Auth::guard('client')->id();
        $projects = Project::where('client_id', $clientId)->get();
        $projectIds = $projects->pluck('id');

        $tasks = Task::whereIn('project_id', $projectIds)
            ->where('is_hidden', false)
            ->with('project')
            ->orderBy('due_date', 'asc')
            ->get();

        // Sort by status priority: in_progress first, then review, then todo, then approved
        $statusOrder = [
            'in_progress' => 1,
            'review' => 2,
            'todo' => 3,
            'approved' => 4,
        ];
        $tasks = $tasks->sortBy(fn ($task) => $statusOrder[$task->status] ?? 5)->values();

        $stats = [
            'total_projects' => $projects->count(),
            'total_tasks' => $tasks->count(),
            'todo_tasks' => $tasks->where('status', 'todo')->count(),
            'in_progress_tasks' => $tasks->where('status', 'in_progress')->count(),
            'review_tasks' => $tasks->where('status', 'review')->count(),
            'approved_tasks' => $tasks->where('status', 'approved')->count(),
        ];

        return Inertia::render('client/dashboard', [
            'projects' => $projects,
            'tasks' => $tasks,
            'stats' => $stats,
        ]);
    }

    public function markNotificationRead(Notification $notification)
    {
        if ((int) $notification->client_id !== (int) Auth::guard('client')->id()) {
            abort(403);
        }
        $notification->update(['read_at' => now()]);

        return back();
    }

    public function markAllNotificationsRead()
    {
        Notification::where('client_id', Auth::guard('client')->id())
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return back();
    }

    public function changePassword(Request $request)
    {
        $request->validate([
            'current_password' => ['required', 'current_password:client'],
            'new_password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $client = Auth::guard('client')->user();

        $client->update([
            'password' => Hash::make($request->new_password),
        ]);

        return back()->with('success', 'Password changed successfully.');
    }
}
