<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use App\Mail\ActivityNotification;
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

        $managers = \App\Models\Staff::where('role', 'project_manager')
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
            'client_id' => ['required', 'exists:clients,id'],
            'project_manager_id' => ['nullable', 'exists:staff,id'],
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

        \App\Models\Notification::create([
            'client_id' => $project->client_id,
            'title' => 'New Project Assigned',
            'message' => 'Admin created a new project: "' . $project->name . '".',
            'project_id' => $project->id,
        ]);

        try {
            Mail::to($project->client->email)->send(new ActivityNotification(
                'New Project Assigned: ' . $project->name,
                'Admin has created a new project for you: "' . $project->name . '". Description: ' . ($project->description ?: 'N/A'),
                url('/client/projects')
            ));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Mail failure on project store: ' . $e->getMessage());
        }

        return back()->with('success', 'Project created successfully.');
    }

    public function update(Request $request, Project $project)
    {
        $request->validate([
            'client_id' => ['required', 'exists:clients,id'],
            'project_manager_id' => ['nullable', 'exists:staff,id'],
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

        try {
            Mail::to($manager->email)->send(new ActivityNotification(
                'Project Assigned to You: ' . $project->name,
                'Admin has assigned the project "' . $project->name . '" to you as Project Manager. Description: ' . ($project->description ?: 'N/A'),
                url('/manager/dashboard')
            ));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Mail failure on manager assignment: ' . $e->getMessage());
        }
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
