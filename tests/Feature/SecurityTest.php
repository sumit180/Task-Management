<?php

use App\Models\Notification;
use App\Support\HtmlSanitizer;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

require_once __DIR__.'/Helpers.php';

beforeEach(fn () => Mail::fake());

test('html sanitizer strips scripts, event handlers and javascript links', function () {
    $clean = HtmlSanitizer::clean('<p onclick="x()">Hi <b>there</b></p><script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">bad</a><a href="https://ok.com">ok</a>');

    expect($clean)->toContain('<p>Hi <b>there</b></p>')
        ->not->toContain('<script')
        ->not->toContain('onerror')
        ->not->toContain('onclick')
        ->not->toContain('javascript:')
        ->toContain('href="https://ok.com"');
});

test('client task description is sanitized before saving', function () {
    $client = makeClient();
    $task = makeTask(makeProject($client));

    $this->actingAs($client, 'client')
        ->put("/client/tasks/{$task->id}", ['description' => '<p>Fix</p><img src=x onerror="fetch(1)">'])
        ->assertRedirect();

    expect($task->fresh()->description)->toBe('<p>Fix</p>');
});

test('client cannot open another client task', function () {
    $owner = makeClient();
    $other = makeClient();
    $task = makeTask(makeProject($owner));

    $this->actingAs($other, 'client')->get("/client/tasks/{$task->id}")->assertForbidden();
    $this->actingAs($other, 'client')->patch("/client/tasks/{$task->id}/status", ['status' => 'approved'])->assertForbidden();
});

test('employee cannot open a task that is not assigned to them', function () {
    $employee = makeStaff('employee');
    $task = makeTask(makeProject(makeClient()));

    $this->actingAs($employee, 'staff')->get("/employee/tasks/{$task->id}")->assertForbidden();
});

test('employee cannot use manager routes', function () {
    $this->actingAs(makeStaff('employee'), 'staff')->get('/manager/dashboard')->assertForbidden();
});

test('login is rate limited', function () {
    $admin = makeAdmin();

    foreach (range(1, 5) as $i) {
        $this->post('/admin/login', ['email' => $admin->email, 'password' => 'wrong'])->assertRedirect();
    }

    $this->post('/admin/login', ['email' => $admin->email, 'password' => 'wrong'])->assertStatus(429);
});

test('otp is burned after too many wrong attempts', function () {
    $client = makeClient();

    $this->post('/client/forgot-password', ['email' => $client->email])->assertRedirect();
    expect(DB::table('password_reset_tokens')->where('email', 'client|'.strtolower($client->email))->exists())->toBeTrue();

    foreach (range(1, 5) as $i) {
        $this->post('/client/reset-password', [
            'email' => $client->email, 'otp' => '000000', 'password' => 'newpassword', 'password_confirmation' => 'newpassword',
        ]);
    }

    expect(DB::table('password_reset_tokens')->count())->toBe(0);
});

test('a client otp cannot reset an admin account with the same email', function () {
    $admin = makeAdmin(['email' => 'same@test.com']);
    DB::table('password_reset_tokens')->insert(['email' => 'client|same@test.com', 'token' => Hash::make('123456'), 'created_at' => now()]);

    $this->post('/admin/reset-password', [
        'email' => 'same@test.com', 'otp' => '123456', 'password' => 'hacked123', 'password_confirmation' => 'hacked123',
    ])->assertSessionHasErrors('otp');

    expect(Hash::check('hacked123', $admin->fresh()->password))->toBeFalse();
});

test('forgot password does not reveal whether an account exists', function () {
    $this->post('/client/forgot-password', ['email' => 'nobody@test.com'])
        ->assertRedirect()
        ->assertSessionHasNoErrors();
});

test('staff can reset password with otp', function () {
    $staff = makeStaff('employee');
    DB::table('password_reset_tokens')->insert(['email' => 'staff|'.strtolower($staff->email), 'token' => Hash::make('654321'), 'created_at' => now()]);

    $this->post('/staff/reset-password', [
        'email' => $staff->email, 'otp' => '654321', 'password' => 'brandnew123', 'password_confirmation' => 'brandnew123',
    ])->assertRedirect('/staff/login');

    expect(Hash::check('brandnew123', $staff->fresh()->password))->toBeTrue();
});

test('uploaded files are private and only visible to people on the task', function () {
    Storage::fake('local');
    Storage::fake('public');

    $admin = makeAdmin();
    $owner = makeClient();
    $other = makeClient();
    $task = makeTask(makeProject($owner));

    $this->actingAs($admin, 'admin')
        ->post("/admin/tasks/{$task->id}/attachments", ['file' => UploadedFile::fake()->createWithContent('design.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='))])
        ->assertRedirect();

    $attachment = $task->attachments()->first();
    Storage::disk('local')->assertExists($attachment->file_path);
    Storage::disk('public')->assertMissing($attachment->file_path);

    // Forget the admin login so only the client guard is authenticated.
    $this->app['auth']->forgetGuards();

    $this->actingAs($owner, 'client')->get($attachment->url)->assertOk();
    $this->app['auth']->forgetGuards();
    $this->actingAs($other, 'client')->get($attachment->url)->assertForbidden();
});

test('admin marking notifications read does not affect client notifications', function () {
    $admin = makeAdmin();
    $client = makeClient();

    $adminNotif = Notification::create([
        'client_id' => null,
        'title' => 'Admin alert',
        'message' => 'For admin',
    ]);
    $clientNotif = Notification::create([
        'client_id' => $client->id,
        'title' => 'Client alert',
        'message' => 'For client',
    ]);

    $this->actingAs($admin, 'admin')
        ->post("/admin/notifications/{$clientNotif->id}/read")
        ->assertForbidden();

    $this->actingAs($admin, 'admin')
        ->post('/admin/notifications/read-all')
        ->assertRedirect();

    expect($adminNotif->fresh()->read_at)->not->toBeNull()
        ->and($clientNotif->fresh()->read_at)->toBeNull();
});

test('manager dashboard only exposes assignable team employees', function () {
    $manager = makeStaff('project_manager');
    $otherManager = makeStaff('project_manager');
    $ownEmployee = makeStaff('employee', ['manager_id' => $manager->id, 'name' => 'Own Dev']);
    $unassignedEmployee = makeStaff('employee', ['manager_id' => null, 'name' => 'Free Dev']);
    $otherEmployee = makeStaff('employee', ['manager_id' => $otherManager->id, 'name' => 'Other Dev']);

    $this->actingAs($manager, 'staff')
        ->get('/manager/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('staff/manager-dashboard')
            ->has('employees', 2)
            ->where('employees', function ($employees) use ($ownEmployee, $unassignedEmployee, $otherEmployee) {
                $ids = collect($employees)->pluck('id')->all();

                return in_array($ownEmployee->id, $ids, true)
                    && in_array($unassignedEmployee->id, $ids, true)
                    && ! in_array($otherEmployee->id, $ids, true);
            })
        );
});
