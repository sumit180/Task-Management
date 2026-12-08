<?php

namespace App\Http\Controllers\Staff\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class LoginController extends Controller
{
    public function showLoginForm()
    {
        if (Auth::guard('staff')->check()) {
            return redirect(Auth::guard('staff')->user()->isProjectManager()
                ? route('manager.dashboard')
                : route('employee.dashboard'));
        }

        return Inertia::render('staff/login');
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required'],
        ]);

        if (Auth::guard('staff')->attempt($credentials, $request->boolean('remember'))) {
            $request->session()->regenerate();

            return redirect()->intended(Auth::guard('staff')->user()->isProjectManager()
                ? route('manager.dashboard')
                : route('employee.dashboard'));
        }

        return back()->withErrors([
            'email' => 'The provided credentials do not match our staff records.',
        ])->onlyInput('email');
    }

    public function logout(Request $request)
    {
        Auth::guard('staff')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('staff.login');
    }
}
