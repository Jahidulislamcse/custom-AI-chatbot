# Production Deployment & Meta App Review Checklist

## 1. Server Setup (Ubuntu + Nginx + Supervisor + MySQL)
1. Clone repo to `/var/www/chatbot`, run `composer install --no-dev --optimize-autoloader` and `npm ci && npm run build`.
2. Copy `.env.example` to `.env`, set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://yourdomain.com`, MySQL credentials, and Reverb keys.
3. Run `php artisan key:generate && php artisan migrate --force && php artisan config:cache && php artisan route:cache`.
4. Copy `deploy/nginx.conf` to `/etc/nginx/sites-available/chatbot`, enable it, and run `certbot --nginx -d yourdomain.com`.
5. Copy `deploy/supervisor-chatbot.conf` to `/etc/supervisor/conf.d/`, then run `supervisorctl reread && supervisorctl update && supervisorctl start all`.
6. Add daily cron for `deploy/backup-db.sh` (`0 2 * * * /var/www/chatbot/deploy/backup-db.sh`).

## 2. Meta Developer App Setup (One-Time by Super Admin)
1. In Super Admin `/admin/settings`, save **Meta App ID**, **Meta App Secret**, and **Webhook Verify Token**.
2. In Meta Developer Dashboard → **Facebook Login for Business → Settings**:
   - Add Valid OAuth Redirect URI: `https://yourdomain.com/channels/meta/callback`
3. In **Messenger / Instagram / WhatsApp Webhooks**:
   - Callback URL: `https://yourdomain.com/api/webhooks/meta`
   - Verify Token: exact same token saved in `/admin/settings`
   - Subscribe to `messages`, `messaging_postbacks`.

## 3. Meta App Review Checklist (For Public SaaS Clients)
- `pages_show_list` — lets clients select which Facebook Page to connect in 1-Click OAuth.
- `pages_messaging` — lets your bot send/receive Messenger replies.
- `pages_manage_metadata` — lets your app auto-subscribe each client's Page to webhooks.
- `instagram_basic` & `instagram_manage_messages` — lets clients connect Instagram Business DMs.
- `whatsapp_business_messaging` & `whatsapp_business_management` — for WhatsApp Cloud API.
- Record a 1-2 minute screencast showing: Client logs into `/channels` → clicks **Connect Facebook & Instagram** → selects Page → sends test message → AI replies in `/inbox`.
