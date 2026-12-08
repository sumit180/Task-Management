<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TaskStatusChange extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = [
        'task_id',
        'from_status',
        'to_status',
        'changed_by_type',
        'changed_by_id',
        'changed_by_name',
    ];

    public function task()
    {
        return $this->belongsTo(Task::class)->withTrashed();
    }
}
