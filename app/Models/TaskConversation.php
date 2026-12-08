<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TaskConversation extends Model
{
    use HasFactory;

    protected $fillable = [
        'task_id',
        'staff_id',
        'message',
        'image_path',
    ];

    protected $with = ['sender'];

    protected $appends = ['image_url'];

    public function getImageUrlAttribute()
    {
        return $this->image_path ? \Illuminate\Support\Facades\Storage::url($this->image_path) : null;
    }

    public function task()
    {
        return $this->belongsTo(Task::class);
    }

    public function sender()
    {
        return $this->belongsTo(Staff::class, 'staff_id');
    }
}
