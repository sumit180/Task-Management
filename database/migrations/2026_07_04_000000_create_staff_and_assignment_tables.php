<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Staff Table (project managers + employees)
        Schema::create('staff', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->string('role'); // project_manager, employee
            $table->foreignId('created_by_admin_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->foreignId('manager_id')->nullable()->constrained('staff')->nullOnDelete(); // employee's project manager
            $table->rememberToken();
            $table->softDeletes();
            $table->timestamps();
        });

        // Assign whole project to a project manager
        Schema::table('projects', function (Blueprint $table) {
            $table->foreignId('project_manager_id')->nullable()->after('client_id')->constrained('staff')->nullOnDelete();
        });

        // Assign task to an employee + track who created the task
        Schema::table('tasks', function (Blueprint $table) {
            $table->foreignId('assigned_staff_id')->nullable()->after('project_id')->constrained('staff')->nullOnDelete();
            $table->foreignId('created_by_staff_id')->nullable()->after('assigned_staff_id')->constrained('staff')->nullOnDelete();
        });

        // Internal conversation on a task (project manager <-> employee)
        Schema::create('task_conversations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained('tasks')->cascadeOnDelete();
            $table->foreignId('staff_id')->constrained('staff')->cascadeOnDelete();
            $table->text('message');
            $table->string('image_path')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('task_conversations');

        Schema::table('tasks', function (Blueprint $table) {
            $table->dropConstrainedForeignId('assigned_staff_id');
            $table->dropConstrainedForeignId('created_by_staff_id');
        });

        Schema::table('projects', function (Blueprint $table) {
            $table->dropConstrainedForeignId('project_manager_id');
        });

        Schema::dropIfExists('staff');
    }
};
