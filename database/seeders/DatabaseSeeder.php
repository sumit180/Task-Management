<?php

namespace Database\Seeders;

use App\Models\Admin;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Set ADMIN_EMAIL / ADMIN_PASSWORD in .env before seeding. When no
        // password is given a random one is generated and printed once.
        $password = env('ADMIN_PASSWORD') ?: Str::password(16);

        Admin::firstOrCreate(
            ['email' => env('ADMIN_EMAIL', 'sumit@computergyani.com')],
            ['name' => 'System Admin', 'password' => bcrypt($password)],
        );

        if (! env('ADMIN_PASSWORD')) {
            $this->command?->warn('Generated admin password: '.$password);
        }
    }
}
