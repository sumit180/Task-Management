# CG Task Management

Client project tracking and reporting for Computer Gyani.
Built with Laravel 13, Inertia v3 and React (TypeScript).

## Roles

| Role | Login URL | Can do |
|------|-----------|--------|
| Admin | `/admin/login` | Manage clients, staff and projects, all tasks, reports |
| Client | `/client/login` | Create projects/tasks, comment, approve or reject tasks in review |
| Project Manager | `/staff/login` | Create tasks in their projects, assign their team, send tasks for review |
| Employee | `/staff/login` | Work on assigned tasks, talk to the manager |

Task flow: `todo → in_progress → review → approved`. Only the client (or admin) approves.
Every status change is stored in `task_status_changes` and shown on **Admin → Reports**.

## Local setup

Requires PHP 8.4+, Composer and Node 22+.

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-strong-password' php artisan db:seed
npm install
npm run build        # or: composer dev  (server + queue + vite)
```

## Tests

```bash
php artisan test
```

## Deploying to production (Hostinger)

1. **Document root must be `public/`** — never place the project folder itself inside a
   web-accessible folder (e.g. `public_html/task`) without blocking it, or `.env`, the SQLite
   database and logs can be downloaded. The project root `.htaccess` must deny direct access.
2. `.env` on the server:
   - `APP_ENV=production`
   - `APP_DEBUG=false`
   - a unique `APP_KEY`
   - real `MAIL_*` settings
3. Install without dev packages and cache config:
   ```bash
   composer install --no-dev --optimize-autoloader
   php artisan migrate --force
   php artisan config:cache && php artisan route:cache && php artisan view:cache
   ```
4. Build the frontend (`npm run build`) and upload `public/build`.
5. Uploaded files are stored privately in `storage/app/private` and served through
   authenticated routes (`/files/...`). Older uploads in `storage/app/public` keep working.
