<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class Staff extends Authenticatable
{
    use HasFactory, Notifiable, SoftDeletes;

    protected $table = 'staff';

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'created_by_admin_id',
        'manager_id',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'password' => 'hashed',
    ];

    /**
     * Employees a project manager may assign tasks to: their own team
     * plus employees who do not have a manager set yet.
     */
    public function scopeAssignableByManager(Builder $query, int $managerId): Builder
    {
        return $query->where('role', 'employee')
            ->where(fn (Builder $q) => $q->where('manager_id', $managerId)->orWhereNull('manager_id'));
    }

    public function isProjectManager(): bool
    {
        return $this->role === 'project_manager';
    }

    public function isEmployee(): bool
    {
        return $this->role === 'employee';
    }

    public function creator()
    {
        return $this->belongsTo(Admin::class, 'created_by_admin_id');
    }

    public function manager()
    {
        return $this->belongsTo(Staff::class, 'manager_id');
    }

    public function teamMembers()
    {
        return $this->hasMany(Staff::class, 'manager_id');
    }

    public function managedProjects()
    {
        return $this->hasMany(Project::class, 'project_manager_id');
    }

    public function assignedTasks()
    {
        return $this->hasMany(Task::class, 'assigned_staff_id');
    }
}
