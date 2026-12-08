<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'admin' => fn () => $request->user('admin') ? array_merge($request->user('admin')->toArray(), [
                    'notifications' => \App\Models\Notification::whereNull('client_id')->orderBy('created_at', 'desc')->take(10)->get(),
                    'unread_notifications_count' => \App\Models\Notification::whereNull('client_id')->whereNull('read_at')->count(),
                ]) : null,
                'client' => fn () => $request->user('client') ? array_merge($request->user('client')->toArray(), [
                    'notifications' => \App\Models\Notification::where('client_id', $request->user('client')->id)->orderBy('created_at', 'desc')->take(10)->get(),
                    'unread_notifications_count' => \App\Models\Notification::where('client_id', $request->user('client')->id)->whereNull('read_at')->count(),
                ]) : null,
                'staff' => fn () => $request->user('staff') ? $request->user('staff')->toArray() : null,
            ],
            'errors' => fn () => $request->session()->get('errors')
                ? $request->session()->get('errors')->getBag('default')->getMessages()
                : (object) [],
            'flash' => [
                'success' => fn () => $request->session()->get('success') ?? $request->session()->get('status'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
