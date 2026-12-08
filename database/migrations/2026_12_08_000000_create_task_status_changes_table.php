<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // History of every status change, used for reporting and the activity log.
        Schema::create('task_status_changes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained('tasks')->cascadeOnDelete();
            $table->string('from_status')->nullable();
            $table->string('to_status');
            $table->string('changed_by_type')->nullable(); // admin, client, staff
            $table->unsignedBigInteger('changed_by_id')->nullable();
            $table->string('changed_by_name')->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });

        Schema::table('tasks', function (Blueprint $table) {
            $table->timestamp('approved_at')->nullable()->index();
        });

        // Best guess for tasks approved before this column existed.
        DB::table('tasks')->where('status', 'approved')->update(['approved_at' => DB::raw('updated_at')]);
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropIndex(['approved_at']);
            $table->dropColumn('approved_at');
        });

        Schema::dropIfExists('task_status_changes');
    }
};
