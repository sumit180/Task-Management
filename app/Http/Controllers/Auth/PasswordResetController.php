<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Client;
use App\Mail\OtpNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;

class PasswordResetController extends Controller
{
    private function getModel($guard)
    {
        return $guard === 'admin' ? Admin::class : Client::class;
    }

    public function showForgotPasswordForm($guard)
    {
        if (!in_array($guard, ['admin', 'client'])) {
            abort(404);
        }

        return Inertia::render('auth/forgot-password', [
            'guard' => $guard,
        ]);
    }

    public function sendResetOtp(Request $request, $guard)
    {
        if (!in_array($guard, ['admin', 'client'])) {
            abort(404);
        }

        $request->validate([
            'email' => ['required', 'email'],
        ]);

        $model = $this->getModel($guard);
        $user = $model::where('email', $request->email)->first();

        if (!$user) {
            return back()->withErrors(['email' => 'We could not find a user with that email address.']);
        }

        // Generate numeric 6-digit OTP
        $otp = (string) rand(100000, 999999);

        // Store hashed OTP in password_reset_tokens table
        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $request->email],
            [
                'token' => Hash::make($otp),
                'created_at' => now(),
            ]
        );

        try {
            Mail::to($request->email)->send(new OtpNotification($otp));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('OTP send failed: ' . $e->getMessage());
            return back()->withErrors(['email' => 'Failed to send verification email. Please check configuration.']);
        }

        // Redirect to reset form with prefilled email
        return redirect()->route('password.reset', ['guard' => $guard, 'email' => $request->email])
            ->with('status', 'We have emailed your password reset OTP code.');
    }

    public function showResetPasswordForm(Request $request, $guard)
    {
        if (!in_array($guard, ['admin', 'client'])) {
            abort(404);
        }

        return Inertia::render('auth/reset-password', [
            'guard' => $guard,
            'email' => $request->email ?? '',
        ]);
    }

    public function resetPassword(Request $request, $guard)
    {
        if (!in_array($guard, ['admin', 'client'])) {
            abort(404);
        }

        $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'string', 'size:6'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $record = DB::table('password_reset_tokens')->where('email', $request->email)->first();

        if (!$record) {
            return back()->withErrors(['otp' => 'Invalid verification code or session expired.']);
        }

        // Expire token after 10 mins
        if (now()->subMinutes(10)->gt($record->created_at)) {
            DB::table('password_reset_tokens')->where('email', $request->email)->delete();
            return back()->withErrors(['otp' => 'The verification OTP code has expired.']);
        }

        if (!Hash::check($request->otp, $record->token)) {
            return back()->withErrors(['otp' => 'The verification OTP code is incorrect.']);
        }

        $model = $this->getModel($guard);
        $user = $model::where('email', $request->email)->first();

        if ($user) {
            $user->update([
                'password' => Hash::make($request->password),
            ]);
        }

        // Clean up reset token
        DB::table('password_reset_tokens')->where('email', $request->email)->delete();

        return redirect()->route($guard . '.login')->with('success', 'Your password has been reset successfully.');
    }
}
