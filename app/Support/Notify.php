<?php

namespace App\Support;

use App\Mail\ActivityNotification;
use App\Models\Admin;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

use function Illuminate\Support\defer;

/**
 * Sends activity e-mails after the HTTP response has been sent, so a slow
 * SMTP server never blocks the user's request. Failures are only logged.
 */
class Notify
{
    /**
     * @param  string|array<int, string>|null  $to
     */
    public static function mail(string|array|null $to, string $title, string $message, ?string $url = null): void
    {
        $recipients = array_values(array_filter((array) $to));
        if ($recipients === []) {
            return;
        }

        defer(function () use ($recipients, $title, $message, $url) {
            try {
                Mail::to($recipients)->send(new ActivityNotification($title, $message, $url));
            } catch (\Throwable $e) {
                Log::error('Activity mail failed ['.$title.']: '.$e->getMessage());
            }
        });
    }

    /** E-mails of every admin. */
    public static function admins(): array
    {
        return Admin::pluck('email')->all();
    }
}
