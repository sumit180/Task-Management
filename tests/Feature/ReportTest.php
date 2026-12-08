<?php

use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;

require_once __DIR__.'/Helpers.php';

beforeEach(fn () => Mail::fake());

test('reports show progress, overdue tasks and filter by client', function () {
    $admin = makeAdmin();
    $clientA = makeClient(['name' => 'Alpha']);
    $clientB = makeClient(['name' => 'Beta']);
    $projectA = makeProject($clientA, null, ['name' => 'Alpha Site']);
    $projectB = makeProject($clientB, null, ['name' => 'Beta App']);

    makeTask($projectA, ['status' => 'approved']);
    makeTask($projectA, ['status' => 'in_progress', 'due_date' => now()->subDays(3)->toDateString()]);
    makeTask($projectB, ['status' => 'todo']);
    makeTask($projectA, ['status' => 'todo', 'is_hidden' => true]); // hidden tasks are not reported

    $this->actingAs($admin, 'admin')
        ->get('/admin/reports')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/reports')
            ->where('summary.tasks', 3)
            ->where('summary.approved', 1)
            ->where('summary.overdue', 1)
            ->has('projects', 2)
            ->has('overdue', 1)
        );

    $this->actingAs($admin, 'admin')
        ->get('/admin/reports?client_id='.$clientA->id)
        ->assertInertia(fn (Assert $page) => $page
            ->has('projects', 1)
            ->where('projects.0.name', 'Alpha Site')
            ->where('projects.0.progress', 50)
        );
});

test('reports export csv', function () {
    $admin = makeAdmin();
    $project = makeProject(makeClient(), null, ['name' => '=HYPERLINK("x")']);
    makeTask($project, ['title' => 'Homepage']);

    $response = $this->actingAs($admin, 'admin')->get('/admin/reports/export?type=tasks');
    $response->assertOk();
    $csv = $response->streamedContent();
    expect($csv)->toContain('Homepage')
        ->toContain("'=HYPERLINK"); // formula injection neutralised

    $this->actingAs($admin, 'admin')->get('/admin/reports/export?type=projects')->assertOk();
});

test('reports are admin only', function () {
    $this->actingAs(makeClient(), 'client')->get('/admin/reports')->assertRedirect();
});
