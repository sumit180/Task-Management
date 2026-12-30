<?php

use App\Models\Notification;
use App\Models\Task;
use App\Models\TaskStatusChange;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;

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

test('employee follows valid task status transitions and cannot modify approved tasks', function () {
    $manager = makeStaff('project_manager');
    $employee = makeStaff('employee', ['manager_id' => $manager->id]);
    $project = makeProject(makeClient(), $manager);
    $task = makeTask($project, ['status' => 'todo', 'assigned_staff_id' => $employee->id]);

    // Cannot skip directly from todo to review
    $this->actingAs($employee, 'staff')
        ->patch("/employee/tasks/{$task->id}/status", ['status' => 'review'])
        ->assertSessionHas('error');
    expect($task->fresh()->status)->toBe('todo');

    // Valid: todo -> in_progress -> review
    $this->actingAs($employee, 'staff')
        ->patch("/employee/tasks/{$task->id}/status", ['status' => 'in_progress'])
        ->assertSessionHas('success');
    expect($task->fresh()->status)->toBe('in_progress');

    $this->actingAs($employee, 'staff')
        ->patch("/employee/tasks/{$task->id}/status", ['status' => 'review'])
        ->assertSessionHas('success');
    expect($task->fresh()->status)->toBe('review');

    // Cannot revert from review back to in_progress
    $this->actingAs($employee, 'staff')
        ->patch("/employee/tasks/{$task->id}/status", ['status' => 'in_progress'])
        ->assertSessionHas('error');
    expect($task->fresh()->status)->toBe('review');

    // Cannot modify an already approved task
    $task->update(['status' => 'approved']);
    $approvedAt = $task->fresh()->approved_at;

    $this->actingAs($employee, 'staff')
        ->patch("/employee/tasks/{$task->id}/status", ['status' => 'in_progress'])
        ->assertSessionHas('error');

    expect($task->fresh()->status)->toBe('approved')
        ->and($task->fresh()->approved_at)->toEqual($approvedAt);
});

test('hidden tasks are excluded from client, manager and employee dashboards', function () {
    $client = makeClient();
    $manager = makeStaff('project_manager');
    $employee = makeStaff('employee', ['manager_id' => $manager->id]);
    $project = makeProject($client, $manager);

    $visible = makeTask($project, ['assigned_staff_id' => $employee->id, 'is_hidden' => false]);
    makeTask($project, ['assigned_staff_id' => $employee->id, 'is_hidden' => true]);

    $this->actingAs($client, 'client')
        ->get('/client/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('tasks', 1)
            ->where('tasks.0.id', $visible->id)
        );

    $this->app['auth']->forgetGuards();
    $this->actingAs($manager, 'staff')
        ->get('/manager/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('tasks', 1)
            ->where('tasks.0.id', $visible->id)
        );

    $this->app['auth']->forgetGuards();
    $this->actingAs($employee, 'staff')
        ->get('/employee/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('tasks', 1)
            ->where('tasks.0.id', $visible->id)
        );
});

test('admin task actions do not crash when project was soft deleted', function () {
    $admin = makeAdmin();
    $project = makeProject(makeClient());
    $task = makeTask($project, ['status' => 'todo']);
    $project->delete();

    $this->actingAs($admin, 'admin')
        ->patch("/admin/tasks/{$task->id}/status", ['status' => 'in_progress'])
        ->assertRedirect();

    $this->actingAs($admin, 'admin')
        ->post("/admin/tasks/{$task->id}/feedbacks", ['message' => 'Still safe'])
        ->assertRedirect();

    expect($task->fresh()->status)->toBe('in_progress');
});

test('status change records the guard matching the request when multiple guards are logged in', function () {
    $admin = makeAdmin();
    $client = makeClient();
    $task = makeTask(makeProject($client), ['status' => 'review']);

    $this->actingAs($admin, 'admin')
        ->actingAs($client, 'client')
        ->patch("/client/tasks/{$task->id}/status", ['status' => 'approved'])
        ->assertRedirect();

    $change = TaskStatusChange::where('task_id', $task->id)->latest('id')->first();
    expect($change->changed_by_type)->toBe('client')
        ->and($change->changed_by_id)->toBe($client->id);
});
