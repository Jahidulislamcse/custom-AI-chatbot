window.__TRACKER_STATE__ = {
  "project": "Custom AI Chatbot SaaS (Laravel 11/12 + Inertia React + Reverb)",
  "updated_at": "2026-12-09T14:40:00+06:00",
  "phases": [
    {
      "id": "p1",
      "title": "Phase 1: SaaS Multi-Tenant Foundation, Auth & Dynamic Settings DB",
      "meta": "12 Tables • Roles (super_admin, tenant_admin, agent) • Encrypted Dynamic Settings • Notifications",
      "steps": [
        { "id": "1.1", "title": "Initialize Laravel 11/12 + Breeze (Inertia.js + React + Tailwind) + Laravel Reverb", "done": true, "test_result": "Laravel v12.12.2, Breeze v2.4.2 (React), Reverb v1.15.0 & Vite build OK" },
        { "id": "1.2", "title": "Create 12 SaaS migrations: plans, subscriptions, businesses, business_settings, users, channel_connections, knowledge_sources, knowledge_chunks, conversations, messages, leads, usage_logs, notifications", "done": true, "test_result": "All 13 SaaS tables & models migrated cleanly" },
        { "id": "1.3", "title": "Implement BelongsToBusiness global scope, EnsureRole & EnsureTenantScope middleware", "done": true, "test_result": "Verified via Phase1SaasFoundationTest (cross-tenant & role guards)" },
        { "id": "1.4", "title": "Build Dynamic SettingsService (DB-driven AI keys/models, widget theme, working hours, notification prefs — zero hardcoded .env business config)", "done": true, "test_result": "Encrypted tenant key & global fallback verified" },
        { "id": "1.5", "title": "Build QuotaService & Seeders (Starter/Pro/Agency plans, Super Admin, Demo Tenant)", "done": true, "test_result": "SaasSeeder + QuotaService limits verified" }
      ],
      "tests": [
        { "id": "t1.1", "title": "php artisan migrate:fresh --seed creates all tables & SaaS plans cleanly", "passed": true, "output": "16 migrations & SaasSeeder completed in 761ms" },
        { "id": "t1.2", "title": "Feature test: Cross-tenant isolation prevents Tenant A from reading Tenant B data", "passed": true, "output": "Phase1SaasFoundationTest passed (30 total tests, 78 assertions)" },
        { "id": "t1.3", "title": "Feature test: SettingsService encrypts/decrypts tenant API keys & falls back cleanly", "passed": true, "output": "Verified encrypted DB storage & fallback in Phase1SaasFoundationTest" }
      ]
    },
    {
      "id": "p2",
      "title": "Phase 2: Modern SaaS Layout, Sidebar Menu & Real-Time Notification Bar",
      "meta": "AppShell.jsx • Separate Pages Routing • Top Notification Bell & Reverb Alerts",
      "steps": [
        { "id": "2.1", "title": "Build modern SaaS AppShell.jsx with collapsible sidebar, tenant switcher/badge & role-based menu items", "done": false, "test_result": "pending" },
        { "id": "2.2", "title": "Configure separate Inertia routes & page stubs for: Overview, Live Inbox, Lead CRM, Knowledge Base, Channels & Widget, Analytics & History, Team, Dynamic Settings, Billing, and Super Admin", "done": false, "test_result": "pending" },
        { "id": "2.3", "title": "Build Top Notification Bar (NotificationBell.jsx + NotificationController): unread badge, dropdown list, sound alert, mark-read, 1-click deep link", "done": false, "test_result": "pending" },
        { "id": "2.4", "title": "Wire Reverb private-business.{id}.notifications for instant Handover, New Lead, Quota 80%/100%, and Webhook Error alerts", "done": false, "test_result": "pending" }
      ],
      "tests": [
        { "id": "t2.1", "title": "Feature test: Role-based navigation & route guards block agents from Settings/Billing/SuperAdmin", "passed": false, "output": "" },
        { "id": "t2.2", "title": "Feature test: NotificationController marks single/all notifications as read & scopes by business_id", "passed": false, "output": "" }
      ]
    },
    {
      "id": "p3",
      "title": "Phase 3: Multi-Tenant Knowledge Base & RAG Training Page",
      "meta": "Separate /knowledge-base Page • PDF/FAQ/Text • Chunking • VectorStore • Test Playground",
      "steps": [
        { "id": "3.1", "title": "Install smalot/pdfparser; build PdfExtractorService (10 MB max) & ChunkingService (400-600 tokens, 50 overlap)", "done": false, "test_result": "pending" },
        { "id": "3.2", "title": "Implement VectorStoreInterface (QdrantVectorStore / PgVectorStore) with mandatory business_id isolation", "done": false, "test_result": "pending" },
        { "id": "3.3", "title": "Build IndexKnowledgeSourceJob (pending -> indexed / failed + failure notification)", "done": false, "test_result": "pending" },
        { "id": "3.4", "title": "Build KnowledgeBaseController & KbManager.jsx (FAQ Q&A CRUD, PDF upload, re-index, Test Chatbot Playground)", "done": false, "test_result": "pending" }
      ],
      "tests": [
        { "id": "t3.1", "title": "Unit test: ChunkingService splits text with accurate overlap & respects max size", "passed": false, "output": "" },
        { "id": "t3.2", "title": "Feature test: Uploading FAQ/PDF enforces max_kb_sources quota & isolates vector search by business_id", "passed": false, "output": "" }
      ]
    },
    {
      "id": "p4",
      "title": "Phase 4: 24/7 AI Engine, Automated Lead Capture & Usage Logging",
      "meta": "Dynamic Model Selection • Tool Calling • Lead Upsert • Quota Enforcement",
      "steps": [
        { "id": "4.1", "title": "Build AiProviderInterface with GeminiProvider & OpenAiProvider reading dynamic tenant/global API keys", "done": false, "test_result": "pending" },
        { "id": "4.2", "title": "Build AiChatService (dynamic system prompt + top-K RAG + 10-15 msg history + QuotaService check + fallback)", "done": false, "test_result": "pending" },
        { "id": "4.3", "title": "Implement save_lead(name, phone, email, inquiry) upsert tool + trigger New Lead notification", "done": false, "test_result": "pending" },
        { "id": "4.4", "title": "Implement request_human_handover(reason) tool + trigger Urgent Handover notification + UsageLog recording", "done": false, "test_result": "pending" }
      ],
      "tests": [
        { "id": "t4.1", "title": "Feature test (Http::fake): AI uses RAG context, calls save_lead upsert without duplicates, logs tokens", "passed": false, "output": "" },
        { "id": "t4.2", "title": "Feature test: Quota exhaustion blocks AI reply & fires 100% Quota Warning notification", "passed": false, "output": "" },
        { "id": "t4.3", "title": "Feature test: LLM timeout/500 triggers dynamic fallback_message gracefully", "passed": false, "output": "" }
      ]
    },
    {
      "id": "p5",
      "title": "Phase 5: Omnichannel Integrations & Channels Page (/channels)",
      "meta": "Website Widget Builder • Meta Messenger & Instagram Webhooks • ChannelSettings.jsx",
      "steps": [
        { "id": "5.1", "title": "Build WidgetController (/session & /messages) resolving tenant via widget_key + dynamic theme/greeting", "done": false, "test_result": "pending" },
        { "id": "5.2", "title": "Build embeddable <script data-key='...'> widget (Vanilla JS + localStorage persistence + Reverb live replies)", "done": false, "test_result": "pending" },
        { "id": "5.3", "title": "Build VerifyMetaSignature middleware & MetaWebhookController (GET challenge, POST fast 200 OK, mid dedup, is_echo filter)", "done": false, "test_result": "pending" },
        { "id": "5.4", "title": "Build MetaMessengerAdapter, MetaInstagramAdapter (24h window + media fallback) & ChannelSettings.jsx page (live widget preview, FB/IG token config, webhook health)", "done": false, "test_result": "pending" }
      ],
      "tests": [
        { "id": "t5.1", "title": "Feature test: Widget session restore, rate limiter (>30/min), and Reverb broadcast", "passed": false, "output": "" },
        { "id": "t5.2", "title": "Feature test: Invalid Meta HMAC returns 403; duplicate mid & is_echo ignored; multi-tenant Page/IG routing works", "passed": false, "output": "" }
      ]
    },
    {
      "id": "p6",
      "title": "Phase 6: Separate Dashboard Pages — Inbox, Leads, Analytics, Team, Settings & Super Admin",
      "meta": "8 Dedicated Inertia React Pages • Live Handover • Dynamic Settings • Super Admin SaaS",
      "steps": [
        { "id": "6.1", "title": "Build OverviewDashboard.jsx (/dashboard): KPI cards, channel chart, quota meter, recent handovers", "done": false, "test_result": "pending" },
        { "id": "6.2", "title": "Build LiveInbox.jsx (/inbox): real-time Reverb chat, Take Over, Manual Reply, Resume Bot, Close + race-condition guard", "done": false, "test_result": "pending" },
        { "id": "6.3", "title": "Build LeadManager.jsx (/leads): CRM table, search/filter, status updates, CSV export", "done": false, "test_result": "pending" },
        { "id": "6.4", "title": "Build UsageAnalytics.jsx (/analytics): searchable conversation history archive + token/cost charts", "done": false, "test_result": "pending" },
        { "id": "6.5", "title": "Build DynamicSettings.jsx (/settings), TeamManager.jsx (/team) & BillingPage.jsx (/billing)", "done": false, "test_result": "pending" },
        { "id": "6.6", "title": "Build Super Admin pages (/admin/tenants, /admin/plans, /admin/analytics) for multi-tenant SaaS management", "done": false, "test_result": "pending" }
      ],
      "tests": [
        { "id": "t6.1", "title": "Feature test: Take Over pauses AI, race-condition guard discards stale AI reply, manual reply routes to Web/FB/IG", "passed": false, "output": "" },
        { "id": "t6.2", "title": "Feature test: Dynamic settings update AI model/prompt/widget theme in DB without code changes", "passed": false, "output": "" },
        { "id": "t6.3", "title": "Feature test: Lead CSV export, Team invite limit (max_agents), and Super Admin tenant/plan CRUD", "passed": false, "output": "" }
      ]
    },
    {
      "id": "p7",
      "title": "Phase 7: Security Hardening, Meta App Review & Production Deployment",
      "meta": "Full Regression Suite • Ubuntu/Nginx/SSL • Supervisor • Backups",
      "steps": [
        { "id": "7.1", "title": "Run full PHPUnit/Pest regression suite & security audit (encrypted tokens, CORS, CSRF, rate limits)", "done": false, "test_result": "pending" },
        { "id": "7.2", "title": "Prepare Nginx + Let's Encrypt SSL + Supervisor configs (queue:work & reverb:start) + daily DB backup", "done": false, "test_result": "pending" },
        { "id": "7.3", "title": "Complete Meta App Review checklist (pages_messaging, instagram_manage_messages) & SaaS UAT sign-off", "done": false, "test_result": "pending" }
      ],
      "tests": [
        { "id": "t7.1", "title": "Full php artisan test suite passes 100% with zero failures", "passed": false, "output": "" },
        { "id": "t7.2", "title": "HTTPS webhook verification & Supervisor auto-restart verified on staging/VPS", "passed": false, "output": "" }
      ]
    }
  ]
};
