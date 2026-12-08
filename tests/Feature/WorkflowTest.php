<?php

use App\Models\Notification;
use App\Models\Task;
use App\Models\TaskStatusChange;
use Illuminate\Support\Facades\Mail;

require_once __DIR__.'/Helpers.php';

beforeEach(fn () => Mail::fake());

test('manager can create a task without a priority', function () {
    $manager = makeStaff('project_manager');
    $project = makeProject(makeClient(), $manager);

    $this->actingAs($manager, 'staff')
        ->post('/manager/tasks', ['project_id' => $project->id, 'title' => 'New page', 'description' => '<p>Do it</p>'])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $task = Task::where('title', 'New page')->firstOrFail();
    expect($task->priority)->toBe(0)
        ->and($task->created_by_staff_id)->toBe($manager->id);
});

test('manager cannot create tasks in a project they do not manage', function () {
    $manager = makeStaff('project_manager');
    $project = makeProject(makeClient(), makeStaff('project_manager'));

    $this->actingAs($manager, 'staff')
        ->post('/manager/tasks', ['project_id' => $project->id, 'title' => 'X'])
        ->assertNotFound();
});

test('manager cannot approve a task, only send it for review', function () {
    $manager = makeStaff('project_manager');
    $client = makeClient();
    $task = makeTask(makeProject($client, $manager), ['status' => 'in_progress']);

    $this->actingAs($manager, 'staff')
        ->patch("/manager/tasks/{$task->id}/status", ['status' => 'approved'])
        ->assertSessionHasErrors('status');

    $this->actingAs($manager, 'staff')
        ->patch("/manager/tasks/{$task->id}/status", ['status' => 'review'])
        ->assertSessionHasNoErrors();

    expect($task->fresh()->status)->toBe('review');
    // The client is told the task is ready for review.
    expect(Notification::where('client_id', $client->id)->where('task_id', $task->id)->exists())->toBeTrue();
});

test('manager can only assign employees from their own team', function () {
    $manager = makeStaff('project_manager');
    $ownEmployee = makeStaff('employee', ['manager_id' => $manager->id]);
    $otherEmployee = makeStaff('employee', ['manager_id' => makeStaff('project_manager')->id]);
    $anotherManager = makeStaff('project_manager');
    $task = makeTask(makeProject(makeClient(), $manager));

    $this->actingAs($manager, 'staff')
        ->patch("/manager/tasks/{$task->id}/assign", ['assigned_staff_id' => $otherEmployee->id])
        ->assertSessionHasErrors('assigned_staff_id');

    $this->actingAs($manager, 'staff')
        ->patch("/manager/tasks/{$task->id}/assign", ['assigned_staff_id' => $anotherManager->id])
        ->assertSessionHasErrors('assigned_staff_id');

    $this->actingAs($manager, 'staff')
        ->patch("/manager/tasks/{$task->id}/assign", ['assigned_staff_id' => $ownEmployee->id])
        ->assertSessionHasNoErrors();

    expect($task->fresh()->assigned_staff_id)->toBe($ownEmployee->id);
});

test('client approval records status history and approved date', function () {
    $client = makeClient();
    $task = makeTask(makeProject($client), ['status' => 'review']);

    $this->actingAs($client, 'client')
        ->patch("/client/tasks/{$task->id}/status", ['status' => 'approved'])
        ->assertRedirect();

    $task->refresh();
    expect($task->status)->toBe('approved')
        ->and($task->approved_at)->not->toBeNull();

    $change = TaskStatusChange::where('task_id', $task->id)->latest('id')->first();
    expect($change->from_status)->toBe('review')
        ->and($change->to_status)->toBe('approved')
        ->and($change->changed_by_type)->toBe('client');
});

test('client can disapprove a task under review with a reason', function () {
    $client = makeClient();
    $task = makeTask(makeProject($client), ['status' => 'review']);

    $this->actingAs($client, 'client')
        ->patch("/client/tasks/{$task->id}/status", ['status' => 'in_progress', 'message' => 'Logo too small'])
        ->assertRedirect();

    expect($task->fresh()->status)->toBe('in_progress')
        ->and($task->feedbacks()->latest('id')->first()->message)->toContain('Logo too small');
});

test('admin reorder skips deleted tasks instead of crashing', function () {
    $admin = makeAdmin();
    $project = makeProject(makeClient());
    $live = makeTask($project);
    $deleted = makeTask($project);
    $deleted->delete();

    $this->actingAs($admin, 'admin')
        ->post('/admin/tasks/reorder', ['task_ids' => [$deleted->id, $live->id], 'status' => 'in_progress'])
        ->assertRedirect();

    expect($live->fresh()->status)->toBe('in_progress');
});

test('admin dashboard still works when a client was deleted', function () {
    $admin = makeAdmin();
    $client = makeClient();
    makeTask(makeProject($client));
    $client->delete();

    $this->actingAs($admin, 'admin')->get('/admin/dashboard')->assertOk();
});
