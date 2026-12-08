<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Project;
use App\Models\Task;
use App\Models\TaskStatusChange;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Client / project progress reporting for admins.
 */
class ReportController extends Controller
{
    public function index(Request $request)
    {
        $filters = $this->filters($request);
        $today = CarbonImmutable::today();

        $tasks = $this->taskQuery($filters)->with(['project.client', 'assignedStaff'])->get();
        $projects = $this->projectQuery($filters)->with(['client', 'projectManager'])->orderBy('name')->get();

        $projectRows = $projects->map(fn (Project $project) => $this->projectRow(
            $project,
            $tasks->where('project_id', $project->id),
            $filters,
            $today,
        ))->values();

        $overdue = $tasks->filter(fn (Task $t) => $this->isOverdue($t, $today))
            ->sortBy('due_date')
            ->values()
            ->map(fn (Task $t) => [
                'id' => $t->id,
                'title' => $t->title,
                'status' => $t->status,
                'due_date' => $t->due_date,
                'days_overdue' => (int) CarbonImmutable::parse($t->due_date)->diffInDays($today),
                'project' => $t->project?->name,
                'client' => $t->project?->client?->name,
                'assignee' => $t->assignedStaff?->name,
            ]);

        $activity = TaskStatusChange::query()
            ->whereIn('task_id', $tasks->pluck('id'))
            ->when($filters['from'], fn ($q, $from) => $q->where('created_at', '>=', $from->startOfDay()))
            ->when($filters['to'], fn ($q, $to) => $q->where('created_at', '<=', $to->endOfDay()))
            ->with('task:id,title,project_id')
            ->latest('created_at')
            ->limit(100)
            ->get()
            ->map(fn (TaskStatusChange $c) => [
                'id' => $c->id,
                'task_id' => $c->task_id,
                'task' => $c->task?->title,
                'from' => $c->from_status,
                'to' => $c->to_status,
                'by' => $c->changed_by_name ? $c->changed_by_name.' ('.$c->changed_by_type.')' : 'System',
                'at' => $c->created_at,
            ]);

        $total = $tasks->count();
        $approved = $tasks->where('status', 'approved')->count();

        return Inertia::render('admin/reports', [
            'filters' => [
                'client_id' => $filters['client_id'],
                'project_id' => $filters['project_id'],
                'from' => $filters['from']?->toDateString(),
                'to' => $filters['to']?->toDateString(),
            ],
            'summary' => [
                'projects' => $projects->count(),
                'tasks' => $total,
                'todo' => $tasks->where('status', 'todo')->count(),
                'in_progress' => $tasks->where('status', 'in_progress')->count(),
                'review' => $tasks->where('status', 'review')->count(),
                'approved' => $approved,
                'overdue' => $overdue->count(),
                'completion' => $total ? (int) round($approved / $total * 100) : 0,
                'approved_in_period' => $projectRows->sum('approved_in_period'),
                'created_in_period' => $projectRows->sum('created_in_period'),
            ],
            'projects' => $projectRows,
            'overdue' => $overdue,
            'activity' => $activity,
            'clients' => Client::orderBy('name')->get(['id', 'name', 'company_name']),
            'projectOptions' => Project::orderBy('name')->get(['id', 'name', 'client_id']),
        ]);
    }

    /** CSV export (opens in Excel / Google Sheets). type = projects | tasks */
    public function export(Request $request): StreamedResponse
    {
        $filters = $this->filters($request);
        $today = CarbonImmutable::today();
        $type = $request->query('type') === 'tasks' ? 'tasks' : 'projects';
        $filename = 'report-'.$type.'-'.$today->toDateString().'.csv';

        if ($type === 'tasks') {
            $tasks = $this->taskQuery($filters)->with(['project.client', 'assignedStaff'])->orderBy('project_id')->get();
            $header = ['Task ID', 'Task', 'Project', 'Client', 'Assigned To', 'Status', 'Due Date', 'Overdue', 'Created', 'Approved At'];
            $rows = $tasks->map(fn (Task $t) => [
                $t->id,
                $t->title,
                $t->project?->name,
                $t->project?->client?->name,
                $t->assignedStaff?->name,
                $t->status,
                $t->due_date,
                $this->isOverdue($t, $today) ? 'Yes' : 'No',
                $t->created_at?->toDateString(),
                $t->approved_at?->toDateTimeString(),
            ]);
        } else {
            $tasks = $this->taskQuery($filters)->get();
            $projects = $this->projectQuery($filters)->with(['client', 'projectManager'])->orderBy('name')->get();
            $header = ['Project', 'Client', 'Company', 'Project Manager', 'Status', 'Total Tasks', 'To Do', 'In Progress', 'Review', 'Approved', 'Overdue', 'Progress %', 'Created In Period', 'Approved In Period'];
            $rows = $projects->map(function (Project $p) use ($tasks, $filters, $today) {
                $r = $this->projectRow($p, $tasks->where('project_id', $p->id), $filters, $today);

                return [$r['name'], $r['client'], $r['company'], $r['manager'], $r['status'], $r['total'], $r['todo'], $r['in_progress'], $r['review'], $r['approved'], $r['overdue'], $r['progress'], $r['created_in_period'], $r['approved_in_period']];
            });
        }

        return response()->streamDownload(function () use ($header, $rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // UTF-8 BOM so Excel shows Hindi/special characters correctly
            fputcsv($out, $header);
            foreach ($rows as $row) {
                fputcsv($out, array_map([$this, 'csvSafe'], $row));
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Prevent spreadsheet formula injection from user-entered text. */
    private function csvSafe($value)
    {
        if (is_string($value) && $value !== '' && in_array($value[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'".$value;
        }

        return $value;
    }

    private function filters(Request $request): array
    {
        $request->validate([
            'client_id' => ['nullable', 'integer'],
            'project_id' => ['nullable', 'integer'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);

        return [
            'client_id' => $request->integer('client_id') ?: null,
            'project_id' => $request->integer('project_id') ?: null,
            'from' => $request->filled('from') ? CarbonImmutable::parse($request->input('from')) : null,
            'to' => $request->filled('to') ? CarbonImmutable::parse($request->input('to')) : null,
        ];
    }

    private function projectQuery(array $f): Builder
    {
        return Project::query()
            ->when($f['client_id'], fn ($q, $id) => $q->where('client_id', $id))
            ->when($f['project_id'], fn ($q, $id) => $q->where('id', $id));
    }

    /** Tasks of the selected projects (hidden tasks excluded). */
    private function taskQuery(array $f): Builder
    {
        return Task::query()
            ->where('is_hidden', false)
            ->whereIn('project_id', $this->projectQuery($f)->select('id'));
    }

    private function isOverdue(Task $task, CarbonImmutable $today): bool
    {
        return $task->due_date && $task->status !== 'approved'
            && CarbonImmutable::parse($task->due_date)->lt($today);
    }

    private function inPeriod($date, array $f): bool
    {
        if (! $date) {
            return false;
        }
        $date = CarbonImmutable::parse($date);

        return (! $f['from'] || $date->gte($f['from']->startOfDay()))
            && (! $f['to'] || $date->lte($f['to']->endOfDay()));
    }

    private function projectRow(Project $project, Collection $tasks, array $f, CarbonImmutable $today): array
    {
        $total = $tasks->count();
        $approved = $tasks->where('status', 'approved')->count();

        return [
            'id' => $project->id,
            'name' => $project->name,
            'client' => $project->client?->name,
            'company' => $project->client?->company_name,
            'manager' => $project->projectManager?->name,
            'status' => $project->status,
            'total' => $total,
            'todo' => $tasks->where('status', 'todo')->count(),
            'in_progress' => $tasks->where('status', 'in_progress')->count(),
            'review' => $tasks->where('status', 'review')->count(),
            'approved' => $approved,
            'overdue' => $tasks->filter(fn (Task $t) => $this->isOverdue($t, $today))->count(),
            'progress' => $total ? (int) round($approved / $total * 100) : 0,
            'created_in_period' => $tasks->filter(fn (Task $t) => $this->inPeriod($t->created_at, $f))->count(),
            'approved_in_period' => $tasks->filter(fn (Task $t) => $this->inPeriod($t->approved_at, $f))->count(),
        ];
    }
}
