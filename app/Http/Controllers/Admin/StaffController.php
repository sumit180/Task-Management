<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class StaffController extends Controller
{
    public function index()
    {
        $staff = Staff::with('manager')
            ->withCount(['managedProjects', 'assignedTasks'])
            ->orderBy('role', 'asc')
            ->orderBy('name', 'asc')
            ->get();

        $trashedStaff = Staff::onlyTrashed()
            ->with('manager')
            ->orderBy('name', 'asc')
            ->get();

        $managers = Staff::where('role', 'project_manager')
            ->orderBy('name', 'asc')
            ->get();

        return Inertia::render('admin/staff', [
            'staff' => $staff,
            'trashedStaff' => $trashedStaff,
            'managers' => $managers,
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:staff'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'in:project_manager,employee'],
            'manager_id' => ['nullable', Rule::exists('staff', 'id')->where('role', 'project_manager')->whereNull('deleted_at')],
        ]);

        Staff::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => bcrypt($request->password),
            'role' => $request->role,
            'manager_id' => $request->role === 'employee' ? $request->manager_id : null,
            'created_by_admin_id' => Auth::guard('admin')->id(),
        ]);

        return redirect()->route('admin.staff')->with('success', 'Staff member registered successfully.');
    }

    public function update(Request $request, Staff $staff)
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:staff,email,'.$staff->id],
            'password' => ['nullable', 'string', 'min:8'],
            'role' => ['required', 'in:project_manager,employee'],
            'manager_id' => ['nullable', Rule::exists('staff', 'id')->where('role', 'project_manager')->whereNull('deleted_at')],
        ]);

        $data = [
            'name' => $request->name,
            'email' => $request->email,
            'role' => $request->role,
            'manager_id' => $request->role === 'employee' ? $request->manager_id : null,
        ];

        if ($request->filled('password')) {
            $data['password'] = bcrypt($request->password);
        }

        $staff->update($data);

        return redirect()->route('admin.staff')->with('success', 'Staff member updated successfully.');
    }

    public function destroy(Staff $staff)
    {
        $staff->delete();

        return redirect()->route('admin.staff')->with('success', 'Staff member temporarily deleted successfully.');
    }

    public function restore($id)
    {
        $staff = Staff::onlyTrashed()->findOrFail($id);
        $staff->restore();

        return redirect()->route('admin.staff')->with('success', 'Staff member restored successfully.');
    }
}
