<?php

use App\Models\Admin;
use App\Models\Client;
use App\Models\Project;
use App\Models\Staff;
use App\Models\Task;

function makeAdmin(array $attrs = []): Admin
{
    return Admin::create(array_merge(['name' => 'Admin', 'email' => 'admin'.uniqid().'@test.com', 'password' => 'password'], $attrs));
}

function makeClient(array $attrs = []): Client
{
    return Client::create(array_merge(['name' => 'Client', 'email' => 'client'.uniqid().'@test.com', 'password' => 'password'], $attrs));
}

function makeStaff(string $role, array $attrs = []): Staff
{
    return Staff::create(array_merge(['name' => ucfirst($role), 'email' => $role.uniqid().'@test.com', 'password' => 'password', 'role' => $role], $attrs));
}

function makeProject(Client $client, ?Staff $manager = null, array $attrs = []): Project
{
    return Project::create(array_merge([
        'client_id' => $client->id,
        'project_manager_id' => $manager?->id,
        'name' => 'Project '.uniqid(),
        'status' => 'active',
    ], $attrs));
}

function makeTask(Project $project, array $attrs = []): Task
{
    return Task::create(array_merge([
        'project_id' => $project->id,
        'title' => 'Task '.uniqid(),
        'status' => 'todo',
    ], $attrs));
}
