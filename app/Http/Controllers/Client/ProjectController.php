<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use App\Mail\ActivityNotification;
use Inertia\Inertia;

class ProjectController extends Controller
{
    public function index()
    {
        $clientId = Auth::guard('client')->id();
        $projects = Project::where('client_id', $clientId)
            ->withCount('tasks')
            ->orderBy('created_at', 'desc')
            ->get();

        return Inertia::render('client/projects', [
            'projects' => $projects,
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
        ]);

        $project = Project::create([
            'client_id' => Auth::guard('client')->id(),
            'name' => $request->name,
            'description' => $request->description,
            'status' => 'active',
        ]);

        \App\Models\Notification::create([
            'title' => 'New Project Created',
            'message' => 'Client "' . Auth::guard('client')->user()->name . '" registered a new project: "' . $project->name . '".',
            'project_id' => $project->id,
        ]);

        try {
            $adminEmails = \App\Models\Admin::pluck('email')->toArray();
            if (!empty($adminEmails)) {
                Mail::to($adminEmails)->send(new ActivityNotification(
                    'Client Created Project: ' . $project->name,
                    'Client "' . Auth::guard('client')->user()->name . '" registered a new project: "' . $project->name . '". Description: ' . ($project->description ?: 'N/A'),
                    url('/admin/dashboard')
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Mail failure on client project store: ' . $e->getMessage());
        }

        return redirect()->route('client.projects')->with('success', 'Project created successfully.');
    }
}
