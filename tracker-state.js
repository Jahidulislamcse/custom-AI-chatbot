window.__TRACKER_STATE__ = {
  "project": "Custom AI Chatbot SaaS (Laravel 11/12 + Inertia React + Reverb)",
  "updated_at": "2026-12-11T21:22:30+06:00",
  "phases": [
    {
      "id": "p1",
      "title": "Phase 1: SaaS Multi-Tenant Foundation, Auth & Dynamic Settings DB",
      "meta": "12 Tables • Roles (super_admin, tenant_admin, agent) • Encrypted Dynamic Settings • Notifications",
      "how_to_test": "Run: php artisan migrate:fresh --seed ; php artisan test --filter=Phase1SaasFoundationTest — then open phpMyAdmin -> chatbot_saas to inspect all 14 tables & seeded users.",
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
      "how_to_test": "Run: php artisan serve -> visit / (tabs & pricing), /login (Quick Demo Fill), /settings (save DB settings), /admin/* (Super Admin) -> or run: php artisan test --filter=Phase2",
      "steps": [
        { "id": "2.1", "title": "Build modern SaaS AppShell.jsx with collapsible sidebar, tenant switcher/badge & role-based menu items", "done": true, "test_result": "AppShell.jsx + Landing Welcome.jsx built cleanly with Vite (6.12s)" },
        { "id": "2.2", "title": "Configure separate Inertia routes & page stubs for: Overview, Live Inbox, Lead CRM, Knowledge Base, Channels & Widget, Analytics & History, Team, Dynamic Settings, Billing, and Super Admin", "done": true, "test_result": "All 12 separate routes & React pages wired + DynamicSettings POST verified" },
        { "id": "2.3", "title": "Build Top Notification Bar (NotificationBell.jsx + NotificationController): unread badge, dropdown list, sound alert, mark-read, 1-click deep link", "done": true, "test_result": "NotificationBell + markRead/markAllRead verified in Phase2 tests" },
        { "id": "2.4", "title": "Wire Reverb private-business.{id}.notifications for instant Handover, New Lead, Quota 80%/100%, and Webhook Error alerts", "done": true, "test_result": "TenantNotificationBroadcasted + channels.php + echo.js wired" }
      ],
      "tests": [
        { "id": "t2.1", "title": "Feature test: Role-based navigation & route guards block agents from Settings/Billing/SuperAdmin", "passed": true, "output": "Phase2DashboardAndNotificationsTest passed (33 total tests, 115 assertions)" },
        { "id": "t2.2", "title": "Feature test: NotificationController marks single/all notifications as read & scopes by business_id", "passed": true, "output": "Cross-tenant notification isolation & mark-read verified" }
      ]
    },
    {
      "id": "p3",
      "title": "Phase 3: Multi-Tenant Knowledge Base & RAG Training Page",
      "meta": "Separate /knowledge-base Page • PDF/FAQ/Text • Chunking • VectorStore • Test Playground",
      "how_to_test": "Run php artisan serve + php artisan queue:work -> open /knowledge-base -> add FAQ or PDF -> refresh after 1-2s for 'indexed' -> test in Playground -> or run: php artisan test --filter=Phase3",
      "steps": [
        { "id": "3.1", "title": "Install smalot/pdfparser; build PdfExtractorService (10 MB max) & ChunkingService (400-600 tokens, 50 overlap)", "done": true, "test_result": "smalot/pdfparser v2.15.0 installed + ChunkingServiceTest passed" },
        { "id": "3.2", "title": "Implement VectorStoreInterface (QdrantVectorStore / PgVectorStore) with mandatory business_id isolation", "done": true, "test_result": "DatabaseVectorStore cosine search & business_id isolation verified" },
        { "id": "3.3", "title": "Build IndexKnowledgeSourceJob (pending -> indexed / failed + failure notification)", "done": true, "test_result": "Async indexing & UsageLog recording verified in Phase3KnowledgeBaseTest" },
        { "id": "3.4", "title": "Build KnowledgeBaseController & KbManager.jsx (FAQ Q&A CRUD, PDF upload, re-index, Test Chatbot Playground)", "done": true, "test_result": "KbManager.jsx built (5.71s) + playground & quota verified" }
      ],
      "tests": [
        { "id": "t3.1", "title": "Unit test: ChunkingService splits text with accurate overlap & respects max size", "passed": true, "output": "ChunkingServiceTest passed (36 total tests, 152 assertions)" },
        { "id": "t3.2", "title": "Feature test: Uploading FAQ/PDF enforces max_kb_sources quota & isolates vector search by business_id", "passed": true, "output": "Phase3KnowledgeBaseTest passed (quota, isolation, playground & delete)" }
      ]
    },
    {
      "id": "p4",
      "title": "Phase 4: 24/7 AI Engine, Automated Lead Capture & Usage Logging",
      "meta": "Dynamic Model Selection • Tool Calling • Lead Upsert • Quota Enforcement",
      "how_to_test": "Run: php artisan test --filter=Phase4AiEngineTest (tests RAG, save_lead upsert, handover tool, 100% quota block & 500 fallback) — or add a Gemini/OpenAI key in /settings and test in /knowledge-base Playground.",
      "steps": [
        { "id": "4.1", "title": "Build AiProviderInterface with GeminiProvider & OpenAiProvider reading dynamic tenant/global API keys", "done": true, "test_result": "HybridAiProvider supports Gemini & OpenAI native tool calling" },
        { "id": "4.2", "title": "Build AiChatService (dynamic system prompt + top-K RAG + 10-15 msg history + QuotaService check + fallback)", "done": true, "test_result": "RAG + 12-msg history + quota check + fallback verified" },
        { "id": "4.3", "title": "Implement save_lead(name, phone, email, inquiry) upsert tool + trigger New Lead notification", "done": true, "test_result": "LeadService upsert & New Lead notification verified" },
        { "id": "4.4", "title": "Implement request_human_handover(reason) tool + trigger Urgent Handover notification + UsageLog recording", "done": true, "test_result": "Handover state switch, alert & token/cost UsageLog verified" }
      ],
      "tests": [
        { "id": "t4.1", "title": "Feature test (Http::fake): AI uses RAG context, calls save_lead upsert without duplicates, logs tokens", "passed": true, "output": "Phase4AiEngineTest passed (40 total tests, 203 assertions)" },
        { "id": "t4.2", "title": "Feature test: Quota exhaustion blocks AI reply & fires 100% Quota Warning notification", "passed": true, "output": "Quota block & quota_warning notification verified" },
        { "id": "t4.3", "title": "Feature test: LLM timeout/500 triggers dynamic fallback_message gracefully", "passed": true, "output": "HTTP 500 fallback verified in Phase4AiEngineTest" }
      ]
    },
    {
      "id": "p5",
      "title": "Phase 5: Omnichannel Integrations & Channels Page (/channels)",
      "meta": "Website Widget Builder • Meta Messenger & Instagram Webhooks • ChannelSettings.jsx",
      "how_to_test": "1) Open /channels to copy Widget <script> or connect FB/IG IDs. 2) Run: php artisan test --filter=Phase5OmnichannelTest",
      "steps": [
        { "id": "5.1", "title": "Build WidgetController (/session & /messages) resolving tenant via widget_key + dynamic theme/greeting", "done": true, "test_result": "WidgetController session, messages & throttle:30,1 verified" },
        { "id": "5.2", "title": "Build embeddable <script data-key='...'> widget (Vanilla JS + localStorage persistence + Reverb live replies)", "done": true, "test_result": "public/widget.js + MessageReceived broadcast built" },
        { "id": "5.3", "title": "Build VerifyMetaSignature middleware & MetaWebhookController (GET challenge, POST fast 200 OK, mid dedup, is_echo filter)", "done": true, "test_result": "HMAC 403, hub.challenge, mid dedup & echo skip verified" },
        { "id": "5.4", "title": "Build MetaMessengerAdapter, MetaInstagramAdapter (24h window + media fallback) & ChannelSettings.jsx page (live widget preview, FB/IG token config, webhook health)", "done": true, "test_result": "ChannelController + ChannelSettings.jsx + Meta adapters verified" }
      ],
      "tests": [
        { "id": "t5.1", "title": "Feature test: Widget session restore, rate limiter (>30/min), and Reverb broadcast", "passed": true, "output": "Phase5OmnichannelTest passed (43 total tests, 228 assertions)" },
        { "id": "t5.2", "title": "Feature test: Invalid Meta HMAC returns 403; duplicate mid & is_echo ignored; multi-tenant Page/IG routing works", "passed": true, "output": "Multi-tenant Messenger/IG routing & Send API verified" }
      ]
    },
    {
      "id": "p6",
      "title": "Phase 6: Separate Dashboard Pages — Inbox, Leads, Analytics, Team, Settings & Super Admin",
      "meta": "8 Dedicated Inertia React Pages • Live Handover • Dynamic Settings • Super Admin SaaS",
      "how_to_test": "Log in as owner@demo.test -> test /inbox (Take Over, Send Reply, Resume Bot), /leads (status + CSV export), /analytics, and /team (+ Add Agent & Preview as Agent) -> or run: php artisan test --filter=Phase6WorkspaceFeaturesTest",
      "steps": [
        { "id": "6.1", "title": "Build OverviewDashboard.jsx (/dashboard): KPI cards, channel chart, quota meter, recent handovers", "done": true, "test_result": "OverviewDashboard.jsx live with 7-day chart & KPIs" },
        { "id": "6.2", "title": "Build LiveInbox.jsx (/inbox): real-time Reverb chat, Take Over, Manual Reply, Resume Bot, Close + race-condition guard", "done": true, "test_result": "InboxController + LiveInbox.jsx + race-condition guard verified" },
        { "id": "6.3", "title": "Build LeadManager.jsx (/leads): CRM table, search/filter, status updates, CSV export", "done": true, "test_result": "LeadController + LeadManager.jsx + UTF-8 CSV export verified" },
        { "id": "6.4", "title": "Build UsageAnalytics.jsx (/analytics): searchable conversation history archive + token/cost charts", "done": true, "test_result": "AnalyticsController + UsageAnalytics.jsx verified" },
        { "id": "6.5", "title": "Build DynamicSettings.jsx (/settings), TeamManager.jsx (/team) & BillingPage.jsx (/billing)", "done": true, "test_result": "TeamController (+ max_agents + Preview as Agent), DynamicSettings & Billing live" },
        { "id": "6.6", "title": "Build Super Admin pages (/admin/tenants, /admin/plans, /admin/analytics) for multi-tenant SaaS management", "done": true, "test_result": "6-page Super Admin Control Center + Impersonation verified" }
      ],
      "tests": [
        { "id": "t6.1", "title": "Feature test: Take Over pauses AI, race-condition guard discards stale AI reply, manual reply routes to Web/FB/IG", "passed": true, "output": "Phase6WorkspaceFeaturesTest passed (48 total tests, 275 assertions)" },
        { "id": "t6.2", "title": "Feature test: Dynamic settings update AI model/prompt/widget theme in DB without code changes", "passed": true, "output": "Verified in Phase2 & SuperAdminPanelTest" },
        { "id": "t6.3", "title": "Feature test: Lead CSV export, Team invite limit (max_agents), and Super Admin tenant/plan CRUD", "passed": true, "output": "CSV export, max_agents quota & Super Admin CRUD verified" }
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
