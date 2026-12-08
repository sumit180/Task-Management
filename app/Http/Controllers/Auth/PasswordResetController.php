<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Mail\OtpNotification;
use App\Models\Admin;
use App\Models\Client;
use App\Models\Staff;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Inertia\Inertia;

class PasswordResetController extends Controller
{
    /** OTP validity in minutes. */
    private const OTP_TTL_MINUTES = 10;

    /** Wrong OTP attempts allowed before the code is thrown away. */
    private const MAX_OTP_ATTEMPTS = 5;

    private const GUARDS = [
        'admin' => Admin::class,
        'client' => Client::class,
        'staff' => Staff::class,
    ];

    private function modelFor(string $guard): string
    {
        abort_unless(isset(self::GUARDS[$guard]), 404);

        return self::GUARDS[$guard];
    }

    /**
     * Tokens are stored per guard, so an OTP issued for a client account can
     * never be used to reset an admin/staff account with the same e-mail.
     */
    private function tokenKey(string $guard, string $email): string
    {
        return $guard.'|'.strtolower(trim($email));
    }

    public function showForgotPasswordForm($guard)
    {
        $this->modelFor($guard);

        return Inertia::render('auth/forgot-password', [
            'guard' => $guard,
        ]);
    }

    public function sendResetOtp(Request $request, $guard)
    {
        $model = $this->modelFor($guard);

        $request->validate([
            'email' => ['required', 'email'],
        ]);

        $email = trim($request->email);
        $user = $model::where('email', $email)->first();

        // Same answer whether or not the account exists (no e-mail enumeration).
        $redirect = redirect()->route('password.reset', ['guard' => $guard, 'email' => $email])
            ->with('status', 'If an account exists for that e-mail, a 6-digit OTP code has been sent.');

        if (! $user) {
            return $redirect;
        }

        $otp = (string) random_int(100000, 999999);
        $key = $this->tokenKey($guard, $email);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $key],
            ['token' => Hash::make($otp), 'created_at' => now()]
        );
        RateLimiter::clear('otp-attempts:'.$key);

        try {
            Mail::to($user->email)->send(new OtpNotification($otp));
        } catch (\Throwable $e) {
            Log::error('OTP send failed: '.$e->getMessage());

            return back()->withErrors(['email' => 'Failed to send verification email. Please try again later.']);
        }

        return $redirect;
    }

    public function showResetPasswordForm(Request $request, $guard)
    {
        $this->modelFor($guard);

        return Inertia::render('auth/reset-password', [
            'guard' => $guard,
            'email' => $request->email ?? '',
        ]);
    }

    public function resetPassword(Request $request, $guard)
    {
        $model = $this->modelFor($guard);

        $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'digits:6'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $key = $this->tokenKey($guard, $request->email);
        $attemptsKey = 'otp-attempts:'.$key;
        $record = DB::table('password_reset_tokens')->where('email', $key)->first();

        if (! $record) {
            return back()->withErrors(['otp' => 'Invalid verification code or session expired.']);
        }

        if (now()->subMinutes(self::OTP_TTL_MINUTES)->gt($record->created_at)) {
            DB::table('password_reset_tokens')->where('email', $key)->delete();

            return back()->withErrors(['otp' => 'The verification OTP code has expired.']);
        }

        if (! Hash::check($request->otp, $record->token)) {
            RateLimiter::hit($attemptsKey, self::OTP_TTL_MINUTES * 60);

            if (RateLimiter::attempts($attemptsKey) >= self::MAX_OTP_ATTEMPTS) {
                // Too many wrong guesses: burn the code, a new one must be requested.
                DB::table('password_reset_tokens')->where('email', $key)->delete();
                RateLimiter::clear($attemptsKey);

                return back()->withErrors(['otp' => 'Too many wrong attempts. Please request a new OTP code.']);
            }

            return back()->withErrors(['otp' => 'The verification OTP code is incorrect.']);
        }

        $user = $model::where('email', trim($request->email))->first();
        $user?->update(['password' => Hash::make($request->password)]);

        DB::table('password_reset_tokens')->where('email', $key)->delete();
        RateLimiter::clear($attemptsKey);

        return redirect()->route($guard.'.login')->with('success', 'Your password has been reset successfully.');
    }
}
