<?php

namespace App\Http\Controllers;

use App\Models\Task;
use App\Models\TaskAttachment;
use App\Models\TaskConversation;
use App\Models\TaskFeedback;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Serves uploaded files only to logged-in users who can see the task.
 *
 * New uploads live on the private "local" disk. Files uploaded before this
 * change are still on the "public" disk and are served from there.
 */
class FileController extends Controller
{
    public function attachment(TaskAttachment $attachment)
    {
        $this->authorizeTask($attachment->task, allowClient: true);

        return $this->serve($attachment->file_path, $attachment->file_name);
    }

    public function feedbackImage(TaskFeedback $feedback)
    {
        abort_unless($feedback->image_path, 404);
        // Client feedback thread: admin, the client and the project's manager.
        $this->authorizeTask($feedback->task, allowClient: true, allowEmployee: false);

        return $this->serve($feedback->image_path);
    }

    public function conversationImage(TaskConversation $conversation)
    {
        abort_unless($conversation->image_path, 404);
        // Internal staff conversation: never visible to the client.
        $this->authorizeTask($conversation->task, allowClient: false);

        return $this->serve($conversation->image_path);
    }

    private function authorizeTask(?Task $task, bool $allowClient, bool $allowEmployee = true): void
    {
        abort_unless($task && $task->project, 404);

        if (Auth::guard('admin')->check()) {
            return;
        }

        if ($allowClient && ($client = Auth::guard('client')->user())
            && (int) $task->project->client_id === (int) $client->id) {
            return;
        }

        if ($staff = Auth::guard('staff')->user()) {
            if ($staff->isProjectManager() && (int) $task->project->project_manager_id === (int) $staff->id) {
                return;
            }
            if ($allowEmployee && $staff->isEmployee() && (int) $task->assigned_staff_id === (int) $staff->id) {
                return;
            }
        }

        abort(403);
    }

    private function serve(string $path, ?string $name = null): StreamedResponse
    {
        foreach (['local', 'public'] as $disk) {
            if (Storage::disk($disk)->exists($path)) {
                return Storage::disk($disk)->response($path, $name, [
                    'X-Content-Type-Options' => 'nosniff',
                    'Cache-Control' => 'private, max-age=3600',
                ]);
            }
        }

        abort(404);
    }
}
