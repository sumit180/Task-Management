<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Auth;

class Task extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'project_id',
        'assigned_staff_id',
        'created_by_staff_id',
        'title',
        'description',
        'status',
        'priority',
        'due_date',
        'is_hidden',
        'approved_at',
    ];

    public const STATUSES = ['todo', 'in_progress', 'review', 'approved'];

    protected static function booted(): void
    {
        static::creating(function (Task $task) {
            if ($task->status === 'approved' && ! $task->approved_at) {
                $task->approved_at = now();
            }
        });

        static::created(function (Task $task) {
            $task->recordStatusChange(null);
        });

        static::updating(function (Task $task) {
            if ($task->isDirty('status')) {
                $task->approved_at = $task->status === 'approved' ? now() : null;
            }
        });

        static::updated(function (Task $task) {
            if ($task->wasChanged('status')) {
                $task->recordStatusChange($task->getOriginal('status'));
            }
        });
    }

    /** Store who moved the task to its current status (for reports). */
    public function recordStatusChange(?string $from): void
    {
        [$type, $actor] = self::currentActor();

        TaskStatusChange::create([
            'task_id' => $this->id,
            'from_status' => $from,
            'to_status' => $this->status,
            'changed_by_type' => $type,
            'changed_by_id' => $actor?->id,
            'changed_by_name' => $actor?->name,
        ]);
    }

    private static function currentActor(): array
    {
        $request = app()->bound('request') ? request() : null;
        $guards = ['admin', 'client', 'staff'];

        if ($request) {
            if ($request->is('client*')) {
                $guards = ['client', 'admin', 'staff'];
            } elseif ($request->is('manager*') || $request->is('employee*') || $request->is('staff*')) {
                $guards = ['staff', 'admin', 'client'];
            }
        }

        foreach ($guards as $guard) {
            if ($user = Auth::guard($guard)->user()) {
                return [$guard, $user];
            }
        }

        return [null, null];
    }

    protected $casts = [
        'is_hidden' => 'boolean',
        'approved_at' => 'datetime',
    ];

    public function project()
    {
        return $this->belongsTo(Project::class);
    }

    public function attachments()
    {
        return $this->hasMany(TaskAttachment::class);
    }

    public function feedbacks()
    {
        return $this->hasMany(TaskFeedback::class)->orderBy('created_at', 'asc');
    }

    public function assignedStaff()
    {
        return $this->belongsTo(Staff::class, 'assigned_staff_id');
    }

    public function createdByStaff()
    {
        return $this->belongsTo(Staff::class, 'created_by_staff_id');
    }

    public function statusChanges()
    {
        return $this->hasMany(TaskStatusChange::class)->orderBy('created_at', 'asc');
    }

    public function conversations()
    {
        return $this->hasMany(TaskConversation::class)->orderBy('created_at', 'asc');
    }
}
