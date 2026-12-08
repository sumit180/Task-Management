<?php

use App\Http\Controllers\Admin\Auth\LoginController as AdminLoginController;
use App\Http\Controllers\Admin\ClientController as AdminClientController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\ProjectController as AdminProjectController;
use App\Http\Controllers\Admin\ReportController as AdminReportController;
use App\Http\Controllers\Admin\StaffController as AdminStaffController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\Client\Auth\LoginController as ClientLoginController;
use App\Http\Controllers\Client\DashboardController as ClientDashboardController;
use App\Http\Controllers\Client\ProjectController as ClientProjectController;
use App\Http\Controllers\Client\TaskController as ClientTaskController;
use App\Http\Controllers\FileController;
use App\Http\Controllers\Staff\Auth\LoginController as StaffLoginController;
use App\Http\Controllers\Staff\EmployeeDashboardController;
use App\Http\Controllers\Staff\EmployeeTaskController;
use App\Http\Controllers\Staff\ManagerDashboardController;
use App\Http\Controllers\Staff\ManagerTaskController;
use Illuminate\Support\Facades\Route;

// Public Route
Route::inertia('/', 'welcome')->name('home');

// Forgot & Reset Password Routes
Route::get('/{guard}/forgot-password', [PasswordResetController::class, 'showForgotPasswordForm'])
    ->name('password.request')
    ->where('guard', 'admin|client|staff');
Route::post('/{guard}/forgot-password', [PasswordResetController::class, 'sendResetOtp'])
    ->middleware('throttle:otp-send')
    ->where('guard', 'admin|client|staff');
Route::get('/{guard}/reset-password', [PasswordResetController::class, 'showResetPasswordForm'])
    ->name('password.reset')
    ->where('guard', 'admin|client|staff');
Route::post('/{guard}/reset-password', [PasswordResetController::class, 'resetPassword'])
    ->middleware('throttle:otp-verify')
    ->where('guard', 'admin|client|staff');

// Admin Auth Routes
Route::middleware('guest:admin')->group(function () {
    Route::get('/admin/login', [AdminLoginController::class, 'showLoginForm'])->name('admin.login');
    Route::post('/admin/login', [AdminLoginController::class, 'login'])->middleware('throttle:login');
});

// Admin Protected Routes
Route::middleware('auth:admin')->group(function () {
    Route::post('/admin/logout', [AdminLoginController::class, 'logout'])->name('admin.logout');
    Route::get('/admin/dashboard', [AdminDashboardController::class, 'index'])->name('admin.dashboard');

    // Client management
    Route::get('/admin/clients', [AdminClientController::class, 'index'])->name('admin.clients');
    Route::post('/admin/clients', [AdminClientController::class, 'store'])->name('admin.clients.store');
    Route::put('/admin/clients/{client}', [AdminClientController::class, 'update'])->name('admin.clients.update');
    Route::delete('/admin/clients/{client}', [AdminClientController::class, 'destroy'])->name('admin.clients.destroy');
    Route::post('/admin/clients/{id}/restore', [AdminClientController::class, 'restore'])->name('admin.clients.restore');

    // Staff management (project managers & employees)
    Route::get('/admin/staff', [AdminStaffController::class, 'index'])->name('admin.staff');
    Route::post('/admin/staff', [AdminStaffController::class, 'store'])->name('admin.staff.store');
    Route::put('/admin/staff/{staff}', [AdminStaffController::class, 'update'])->name('admin.staff.update');
    Route::delete('/admin/staff/{staff}', [AdminStaffController::class, 'destroy'])->name('admin.staff.destroy');
    Route::post('/admin/staff/{id}/restore', [AdminStaffController::class, 'restore'])->name('admin.staff.restore');

    // Reports
    Route::get('/admin/reports', [AdminReportController::class, 'index'])->name('admin.reports');
    Route::get('/admin/reports/export', [AdminReportController::class, 'export'])->name('admin.reports.export');

    // Project management
    Route::get('/admin/projects', [AdminProjectController::class, 'index'])->name('admin.projects');
    Route::post('/admin/projects', [AdminProjectController::class, 'store'])->name('admin.projects.store');
    Route::put('/admin/projects/{project}', [AdminProjectController::class, 'update'])->name('admin.projects.update');
    Route::delete('/admin/projects/{project}', [AdminProjectController::class, 'destroy'])->name('admin.projects.destroy');
    Route::post('/admin/projects/{id}/restore', [AdminProjectController::class, 'restore'])->name('admin.projects.restore');

    // Admin created tasks
    Route::post('/admin/tasks', [AdminDashboardController::class, 'storeTask'])->name('admin.tasks.store');

    // Task & Feedback management
    Route::get('/admin/tasks/{task}', [AdminDashboardController::class, 'showTask'])->name('admin.tasks.show');
    Route::put('/admin/tasks/{task}', [AdminDashboardController::class, 'updateTask'])->name('admin.tasks.update');
    Route::delete('/admin/tasks/{task}', [AdminDashboardController::class, 'destroyTask'])->name('admin.tasks.destroy');
    Route::post('/admin/tasks/{id}/restore-deleted', [AdminDashboardController::class, 'restoreDeletedTask'])->name('admin.tasks.restore-deleted');
    Route::patch('/admin/tasks/{task}/status', [AdminDashboardController::class, 'updateStatus'])->name('admin.tasks.status');
    Route::post('/admin/tasks/reorder', [AdminDashboardController::class, 'reorderTasks'])->name('admin.tasks.reorder');
    Route::post('/admin/tasks/{task}/hide', [AdminDashboardController::class, 'hideTask'])->name('admin.tasks.hide');
    Route::post('/admin/tasks/{task}/restore', [AdminDashboardController::class, 'restoreTask'])->name('admin.tasks.restore');
    Route::post('/admin/tasks/{task}/attachments', [AdminDashboardController::class, 'uploadAttachment'])->name('admin.tasks.upload');
    Route::post('/admin/tasks/{task}/feedbacks', [AdminDashboardController::class, 'addFeedback'])->name('admin.tasks.feedback');

    // Notifications management
    Route::post('/admin/notifications/{notification}/read', [AdminDashboardController::class, 'markNotificationRead'])->name('admin.notifications.read');
    Route::post('/admin/notifications/read-all', [AdminDashboardController::class, 'markAllNotificationsRead'])->name('admin.notifications.read-all');

    // Password change
    Route::post('/admin/change-password', [AdminDashboardController::class, 'changePassword'])->name('admin.change-password');
});

// Client Auth Routes
Route::middleware('guest:client')->group(function () {
    Route::get('/client/login', [ClientLoginController::class, 'showLoginForm'])->name('client.login');
    Route::post('/client/login', [ClientLoginController::class, 'login'])->middleware('throttle:login');
});

// Client Protected Routes
Route::middleware('auth:client')->group(function () {
    Route::post('/client/logout', [ClientLoginController::class, 'logout'])->name('client.logout');
    Route::get('/client/dashboard', [ClientDashboardController::class, 'index'])->name('client.dashboard');

    // Project management
    Route::get('/client/projects', [ClientProjectController::class, 'index'])->name('client.projects');
    Route::post('/client/projects', [ClientProjectController::class, 'store'])->name('client.projects.store');

    // Tasks
    Route::post('/client/tasks', [ClientTaskController::class, 'store'])->name('client.tasks.store');
    Route::get('/client/tasks/{task}', [ClientTaskController::class, 'show'])->name('client.tasks.show');
    Route::put('/client/tasks/{task}', [ClientTaskController::class, 'update'])->name('client.tasks.update');
    Route::patch('/client/tasks/{task}/status', [ClientTaskController::class, 'updateStatus'])->name('client.tasks.status');
    Route::post('/client/tasks/{task}/feedbacks', [ClientTaskController::class, 'addFeedback'])->name('client.tasks.feedback');

    // Notifications management
    Route::post('/client/notifications/{notification}/read', [ClientDashboardController::class, 'markNotificationRead'])->name('client.notifications.read');
    Route::post('/client/notifications/read-all', [ClientDashboardController::class, 'markAllNotificationsRead'])->name('client.notifications.read-all');

    // Password change
    Route::post('/client/change-password', [ClientDashboardController::class, 'changePassword'])->name('client.change-password');
});

// Staff Auth Routes (project managers & employees)
Route::middleware('guest:staff')->group(function () {
    Route::get('/staff/login', [StaffLoginController::class, 'showLoginForm'])->name('staff.login');
    Route::post('/staff/login', [StaffLoginController::class, 'login'])->middleware('throttle:login');
});

Route::middleware('auth:staff')->group(function () {
    Route::post('/staff/logout', [StaffLoginController::class, 'logout'])->name('staff.logout');
});

// Project Manager Protected Routes
Route::middleware(['auth:staff', 'staff.role:project_manager'])->group(function () {
    Route::get('/manager/dashboard', [ManagerDashboardController::class, 'index'])->name('manager.dashboard');
    Route::post('/manager/change-password', [ManagerDashboardController::class, 'changePassword'])->name('manager.change-password');

    // Tasks
    Route::post('/manager/tasks', [ManagerTaskController::class, 'store'])->name('manager.tasks.store');
    Route::get('/manager/tasks/{task}', [ManagerTaskController::class, 'show'])->name('manager.tasks.show');
    Route::put('/manager/tasks/{task}', [ManagerTaskController::class, 'update'])->name('manager.tasks.update');
    Route::patch('/manager/tasks/{task}/status', [ManagerTaskController::class, 'updateStatus'])->name('manager.tasks.status');
    Route::patch('/manager/tasks/{task}/assign', [ManagerTaskController::class, 'assignEmployee'])->name('manager.tasks.assign');
    Route::post('/manager/tasks/{task}/messages', [ManagerTaskController::class, 'addMessage'])->name('manager.tasks.message');
});

// Employee Protected Routes
Route::middleware(['auth:staff', 'staff.role:employee'])->group(function () {
    Route::get('/employee/dashboard', [EmployeeDashboardController::class, 'index'])->name('employee.dashboard');
    Route::post('/employee/change-password', [EmployeeDashboardController::class, 'changePassword'])->name('employee.change-password');

    // Tasks
    Route::get('/employee/tasks/{task}', [EmployeeTaskController::class, 'show'])->name('employee.tasks.show');
    Route::patch('/employee/tasks/{task}/status', [EmployeeTaskController::class, 'updateStatus'])->name('employee.tasks.status');
    Route::post('/employee/tasks/{task}/messages', [EmployeeTaskController::class, 'addMessage'])->name('employee.tasks.message');
});

// Uploaded files: served only to logged-in users who can see the task
Route::middleware('auth:admin,client,staff')->group(function () {
    Route::get('/files/attachments/{attachment}', [FileController::class, 'attachment'])->name('files.attachment');
    Route::get('/files/feedback/{feedback}', [FileController::class, 'feedbackImage'])->name('files.feedback');
    Route::get('/files/conversations/{conversation}', [FileController::class, 'conversationImage'])->name('files.conversation');
});
