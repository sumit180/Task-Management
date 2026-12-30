<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Notification;
use App\Models\Project;
use App\Models\Staff;
use App\Support\Notify;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ProjectController extends Controller
{
    public function index()
    {
        $projects = Project::with(['client', 'projectManager'])
            ->withCount('tasks')
            ->orderBy('name', 'asc')
            ->get();

        $trashedProjects = Project::onlyTrashed()
            ->with(['client', 'projectManager'])
            ->withCount('tasks')
            ->orderBy('name', 'asc')
            ->get();

        $clients = Client::orderBy('name', 'asc')->get();

        $managers = Staff::where('role', 'project_manager')
            ->orderBy('name', 'asc')
            ->get();

        return Inertia::render('admin/projects', [
            'projects' => $projects,
            'trashedProjects' => $trashedProjects,
            'clients' => $clients,
            'managers' => $managers,
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'client_id' => ['required', Rule::exists('clients', 'id')->whereNull('deleted_at')],
            'project_manager_id' => ['nullable', Rule::exists('staff', 'id')->where('role', 'project_manager')->whereNull('deleted_at')],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
        ]);

        $project = Project::create([
            'client_id' => $request->client_id,
            'project_manager_id' => $request->project_manager_id,
            'name' => $request->name,
            'description' => $request->description,
            'status' => 'active',
        ]);

        if ($project->project_manager_id) {
            $this->notifyManagerOfAssignment($project);
        }

        Notification::create([
            'client_id' => $project->client_id,
            'title' => 'New Project Assigned',
            'message' => 'Admin created a new project: "'.$project->name.'".',
            'project_id' => $project->id,
        ]);

        Notify::mail($project->client?->email, 'New Project Assigned: '.$project->name,
            'Admin has created a new project for you: "'.$project->name.'". Description: '.(strip_tags((string) $project->description) ?: 'N/A'),
            url('/client/projects'));

        return back()->with('success', 'Project created successfully.');
    }

    public function update(Request $request, Project $project)
    {
        $request->validate([
            'client_id' => ['required', Rule::exists('clients', 'id')->whereNull('deleted_at')],
            'project_manager_id' => ['nullable', Rule::exists('staff', 'id')->where('role', 'project_manager')->whereNull('deleted_at')],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['required', 'in:active,completed'],
        ]);

        $managerChanged = (int) $request->project_manager_id !== (int) $project->project_manager_id;

        $project->update([
            'client_id' => $request->client_id,
            'project_manager_id' => $request->project_manager_id,
            'name' => $request->name,
            'description' => $request->description,
            'status' => $request->status,
        ]);

        if ($managerChanged && $project->project_manager_id) {
            $this->notifyManagerOfAssignment($project);
        }

        return back()->with('success', 'Project updated successfully.');
    }

    private function notifyManagerOfAssignment(Project $project): void
    {
        $manager = $project->projectManager;
        if (! $manager) {
            return;
        }

        Notify::mail($manager->email, 'Project Assigned to You: '.$project->name,
            'Admin has assigned the project "'.$project->name.'" to you as Project Manager. Description: '.(strip_tags((string) $project->description) ?: 'N/A'),
            url('/manager/dashboard'));
    }

    public function destroy(Project $project)
    {
        $project->delete();

        return back()->with('success', 'Project temporarily deleted successfully.');
    }

    public function restore($id)
    {
        $project = Project::onlyTrashed()->findOrFail($id);
        $project->restore();

        return back()->with('success', 'Project restored successfully.');
    }
}
