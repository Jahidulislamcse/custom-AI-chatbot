# Shared Hosting (cPanel) Deployment Guide

This guide configures **ChatBot SaaS** for standard shared cPanel hosting (Apache / LiteSpeed + PHP 8.2+ + MySQL) without requiring Node.js, Supervisor, or Laravel Reverb.

---

## 1. Prepare Your Files Locally (Before Upload)
1. Ensure frontend assets are compiled:
   ```powershell
   npm run build
   ```
   *(Already built into `public/build/` — you do **not** need Node.js on cPanel.)*
2. Zip the project folder `d:\xampp\htdocs\ChatBot` **excluding** `node_modules/` and `.git/` (keep `vendor/` and `public/build/` so you don't even have to run `composer install` on cPanel).

---

## 2. Create MySQL Database in cPanel
1. Open **cPanel → MySQL® Databases** (or **Database Wizard**):
   - Create a database (e.g. `cpaneluser_chatbot`).
   - Create a database user & password, and grant **ALL PRIVILEGES** to the database.
2. Export your local `chatbot_saas` database from XAMPP (`http://localhost/phpmyadmin` → `chatbot_saas` → **Export**) and import it into your new cPanel database via **cPanel → phpMyAdmin → Import** (so your plans, settings, and knowledge base carry over).

---

## 3. Upload & Point Domain to `public/`
1. In **cPanel → File Manager**, create a folder `/home/YOUR_USER/chatbot` (outside `public_html` so `.env` stays private).
2. Upload your `.zip` into `/home/YOUR_USER/chatbot` and **Extract** it.
3. **Point your domain to `public/`:**
   - **If using a Subdomain or Addon Domain:** Go to **cPanel → Domains**, set Document Root to `/home/YOUR_USER/chatbot/public`.
   - **If using your Main Domain (`public_html`):** Move everything from `/home/YOUR_USER/chatbot/public/` into `/home/YOUR_USER/public_html/`, then edit `/home/YOUR_USER/public_html/index.php` so the 3 paths point to `../chatbot/storage/...`, `../chatbot/vendor/autoload.php`, and `../chatbot/bootstrap/app.php`.

---

## 4. Configure `.env` for Shared Hosting
1. Copy `deploy/.env.cpanel.example` to `/home/YOUR_USER/chatbot/.env` (or rename it).
2. Fill in:
   - `APP_URL=https://yourdomain.com`
   - `APP_KEY=` *(copy your existing `APP_KEY` from local `.env` if you imported your local DB, so encrypted API keys/tokens stay readable!)*
   - `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`
3. **Important Shared Hosting Flags (already set in `.env.cpanel.example`):**
   - `BROADCAST_CONNECTION=log` *(disables Reverb port 8080; Live Inbox automatically uses 5-second Live Auto-Sync).*
   - `QUEUE_CONNECTION=sync` *(processes AI replies & Knowledge Base indexing immediately without needing Supervisor).*
   - *(Optional)* If you prefer background queues via cron, set `QUEUE_CONNECTION=database` and add a 1-minute cPanel Cron Job:
     ```bash
     * * * * * /usr/local/bin/php /home/YOUR_USER/chatbot/artisan queue:work --stop-when-empty --max-time=50 >/dev/null 2>&1
     ```

---

## 5. Storage Symlink & Permissions
1. Ensure `/home/YOUR_USER/chatbot/storage` and `bootstrap/cache` are writable (`775`).
2. Create the public storage symlink (for uploaded Logos, Favicons & Avatars) via **cPanel → Terminal** (or a 1-time Cron Job):
   ```bash
   php /home/YOUR_USER/chatbot/artisan storage:link
   ```

---

## 6. Update Meta Developer Dashboard URLs
Once live on `https://yourdomain.com`:
1. **Messenger & WhatsApp Webhook Callback URL:**
   `https://yourdomain.com/api/webhooks/meta`
   *(Verify Token: `mybot_verify_123` or whatever you saved in `/admin/settings`)*
2. **Facebook Login Valid OAuth Redirect URI:**
   `https://yourdomain.com/channels/meta/callback`
