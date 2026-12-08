<?php

namespace App\Providers;

use App\Models\Admin;
use App\Models\Client;
use App\Models\Staff;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureRateLimiting();

        Relation::morphMap([
            'admin' => Admin::class,
            'client' => Client::class,
            'staff' => Staff::class,
        ]);
    }

    /**
     * Brute-force protection for login and password-reset (OTP) endpoints.
     */
    protected function configureRateLimiting(): void
    {
        $emailKey = fn (Request $request) => strtolower((string) $request->input('email')).'|'.$request->ip();

        // 5 login attempts per minute per e-mail+IP, 20 per minute per IP.
        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(5)->by('login:'.$emailKey($request)),
            Limit::perMinute(20)->by('login-ip:'.$request->ip()),
        ]);

        // Sending OTP e-mails: 3 per 10 minutes per e-mail+IP.
        RateLimiter::for('otp-send', fn (Request $request) => [
            Limit::perMinutes(10, 3)->by('otp-send:'.$emailKey($request)),
            Limit::perMinute(10)->by('otp-send-ip:'.$request->ip()),
        ]);

        // Verifying OTP codes: 10 per 10 minutes per IP (per-code limit is in the controller).
        RateLimiter::for('otp-verify', fn (Request $request) => Limit::perMinutes(10, 10)->by('otp-verify:'.$request->ip()));
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
