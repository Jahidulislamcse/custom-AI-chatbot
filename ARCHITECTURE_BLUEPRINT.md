# Architecture Blueprint v3.0: Multi-Tenant SaaS AI Chatbot (Laravel + Inertia React)

Aligned with **SRS v3.0** and upgraded for **Multi-Tenant SaaS** deployment. One platform installation can serve **multiple client businesses** with strict data isolation, per-tenant Meta/Widget channels, and plan-based usage quotas.

---

## 1. SaaS Multi-Tenancy & Isolation Rules

1. **Tenant Key (`business_id`):** Every tenant-owned table (`knowledge_sources`, `knowledge_chunks`, `conversations`, `messages`, `leads`, `usage_logs`, `channel_connections`) carries a non-null `business_id` foreign key.
2. **Role Hierarchy (`users.role`):**
   - `super_admin` — Platform owner (manages all tenants, SaaS plans, subscriptions, and global revenue/token usage).
   - `tenant_admin` — Business owner (manages their business prompt, KB/FAQs, Meta/Widget connections, agents, leads, and plan usage).
   - `agent` — Support agent scoped to one `business_id` (handles Live Inbox, handover, and leads).
3. **Tenant Scoping:**
   - Authenticated dashboard requests resolve `auth()->user()->business_id` (via `EnsureTenantScope` middleware).
   - Vector search (`VectorStoreInterface::search`) **always** filters by `business_id` so one tenant never sees another tenant's FAQ data.
   - Reverb private channels are scoped per tenant: `private-business.{business_id}.inbox`.
4. **Multi-Tenant Webhook Routing (`POST /api/webhooks/meta`):**
   - Reads `entry[0].id` (Facebook Page ID or IG Account ID).
   - Looks up `channel_connections` where `external_account_id = entry[0].id` to resolve the target `business_id` and its `access_token`.
5. **Quota Enforcement:**
   - Before `AiChatService` processes a reply, `QuotaService::canSendAiReply($business)` checks the tenant's active `subscription` against `plans.monthly_message_limit`.

---

## 2. SaaS Database Schema (13 Core Tables)

1. **`plans`** — `id`, `name`, `slug`, `price_bdt`, `monthly_message_limit`, `max_kb_sources`, `max_agents`, `is_active`
2. **`subscriptions`** — `id`, `business_id`, `plan_id`, `status` (`active` | `past_due` | `canceled`), `starts_at`, `ends_at`
3. **`businesses`** — `id`, `name`, `slug`, `widget_key` (UUID), `is_active`
4. **`business_settings`** — `id`, `business_id`, `ai_provider` (`gemini` | `openai`), `ai_model`, `encrypted_api_key`, `system_prompt`, `welcome_message`, `fallback_message`, `widget_color`, `widget_title`, `working_hours_json`, `notify_sound`, `notify_email` *(fully dynamic DB-driven settings)*
5. **`users`** — `id`, `business_id` (nullable for `super_admin`), `name`, `email`, `password`, `role` (`super_admin` | `tenant_admin` | `agent`)
6. **`channel_connections`** — `id`, `business_id`, `channel` (`messenger` | `instagram`), `external_account_id` (Page/IG ID), `access_token` (encrypted), `is_active`
7. **`knowledge_sources`** — `id`, `business_id`, `type` (`faq` | `text` | `pdf`), `title`, `content`, `file_path`, `status` (`pending` | `indexed` | `failed`)
8. **`knowledge_chunks`** — `id`, `business_id`, `knowledge_source_id`, `chunk_text`, `embedding` (`vector` or Qdrant point ID)
9. **`conversations`** — `id`, `business_id`, `channel` (`web` | `messenger` | `instagram`), `external_user_id`, `customer_name`, `status` (`bot_active` | `human_handover` | `closed`), `assigned_agent_id`, `last_message_at`
10. **`messages`** — `id`, `business_id`, `conversation_id`, `sender_type` (`user` | `bot` | `agent`), `sender_id`, `content`, `external_message_id` (unique per channel), `created_at`
11. **`leads`** — `id`, `business_id`, `conversation_id` (unique per lead upsert), `name`, `phone`, `email`, `inquiry`, `channel`, `status` (`new` | `contacted` | `qualified` | `closed`)
12. **`usage_logs`** — `id`, `business_id`, `conversation_id`, `operation` (`chat_reply` | `embedding`), `model`, `prompt_tokens`, `completion_tokens`, `total_tokens`, `estimated_cost`, `created_at`
13. **`notifications`** — `id`, `business_id`, `type` (`handover` | `new_lead` | `quota_warning` | `webhook_error`), `title`, `body`, `action_url`, `read_at`, `created_at`

---

## 3. Directory Structure (Laravel + Inertia React)

```text
app/
├── Contracts/
│   ├── AiProviderInterface.php
│   ├── ChannelAdapterInterface.php
│   └── VectorStoreInterface.php
├── DTOs/
│   ├── IncomingMessageDTO.php
│   └── AiResponseDTO.php
├── Events/
│   ├── MessageReceived.php             # Broadcast to business.{id}.inbox & widget.{convId}
│   └── HandoverRequested.php           # Broadcast to business.{id}.inbox
├── Http/
│   ├── Controllers/
│   │   ├── Api/
│   │   │   ├── MetaWebhookController.php
│   │   │   └── WidgetController.php
│   │   ├── Dashboard/                  # Inertia::render()
│   │   │   ├── InboxController.php
│   │   │   ├── LeadController.php
│   │   │   ├── KnowledgeBaseController.php
│   │   │   ├── ChannelController.php   # Connect Messenger/IG & Widget snippet
│   │   │   └── AnalyticsController.php
│   │   └── Admin/                      # Super Admin SaaS management
│   │       ├── TenantController.php
│   │       └── PlanController.php
│   └── Middleware/
│       ├── VerifyMetaSignature.php
│       ├── EnsureTenantScope.php
│       └── EnsureRole.php
├── Jobs/
│   ├── ProcessIncomingMessageJob.php
│   └── IndexKnowledgeSourceJob.php
├── Models/                             # 11 Models + BelongsToBusiness trait
└── Services/
    ├── Ai/ (AiChatService, GeminiProvider, OpenAiProvider)
    ├── Billing/ (QuotaService)
    ├── Channels/ (ChannelFactory, WebWidgetAdapter, MetaMessengerAdapter, MetaInstagramAdapter)
    └── KnowledgeBase/ (PdfExtractorService, ChunkingService, QdrantVectorStore, PgVectorStore)

resources/js/
├── Layouts/
│   └── AppShell.jsx                    # Modern Sidebar, Top Notification Bar & Tenant Badge
├── Components/
│   └── NotificationBell.jsx            # Real-time Reverb alerts (Handover, Lead, Quota, Errors)
└── Pages/                              # Separate Inertia React Pages per Feature
    ├── Dashboard/OverviewDashboard.jsx # /dashboard
    ├── Inbox/LiveInbox.jsx             # /inbox
    ├── Leads/LeadManager.jsx           # /leads
    ├── KnowledgeBase/KbManager.jsx     # /knowledge-base
    ├── Channels/ChannelSettings.jsx    # /channels
    ├── Analytics/UsageAnalytics.jsx    # /analytics
    ├── Team/TeamManager.jsx            # /team
    ├── Settings/DynamicSettings.jsx    # /settings
    ├── Billing/BillingPage.jsx         # /billing
    └── Admin/ (Tenants.jsx, Plans.jsx, GlobalAnalytics.jsx)
```

---

## 4. Phased Implementation Plan (Distributed into Steps & Tests)

### Phase 1: SaaS Foundation, Auth & Database Schema
- **Step 1.1:** Initialize Laravel 11/12 + Breeze (Inertia.js + React + Tailwind) + Laravel Reverb + `.env` config.
- **Step 1.2:** Create all 11 SaaS migrations (`plans`, `subscriptions`, `businesses`, `users`, `channel_connections`, `knowledge_sources`, `knowledge_chunks`, `conversations`, `messages`, `leads`, `usage_logs`) and Eloquent models with `BelongsToBusiness` tenant scope.
- **Step 1.3:** Implement `EnsureRole`, `EnsureTenantScope`, `QuotaService`, and seeders (Default Plans + Super Admin + Demo Tenant).
- **Testing:** `php artisan migrate:fresh --seed` passes; feature tests verify role access (`super_admin` vs `tenant_admin` vs `agent`) and cross-tenant data isolation.

### Phase 2: Multi-Tenant Knowledge Base & RAG
- **Step 2.1:** Install `smalot/pdfparser`; build `PdfExtractorService` (10 MB limit) and `ChunkingService` (400–600 tokens, 50-token overlap).
- **Step 2.2:** Implement `VectorStoreInterface` (`QdrantVectorStore` / `PgVectorStore`) with mandatory `business_id` filtering.
- **Step 2.3:** Build `IndexKnowledgeSourceJob` (`pending` → `indexed` / `failed`) and `KnowledgeBaseController` + `KbManager.jsx` (with `max_kb_sources` quota check).
- **Testing:** Unit test chunking overlap; feature test FAQ/PDF indexing and tenant-isolated vector retrieval.

### Phase 3: AI Engine, Lead Tooling & SaaS Quota/Usage Tracking
- **Step 3.1:** Build `AiProviderInterface` with `GeminiProvider` and `OpenAiProvider` (chat + embeddings).
- **Step 3.2:** Build `AiChatService` (system prompt + top-K RAG + 10–15 message history + `QuotaService` guard + fallback message).
- **Step 3.3:** Implement `save_lead(name, phone, email, inquiry)` upsert tool, `request_human_handover(reason)` tool, and `UsageLog` token/cost recording.
- **Testing:** Feature tests with `Http::fake()` verify RAG prompt injection, lead upsert deduplication, quota block when limit reached, fallback on 500/timeout, and `usage_logs` persistence.

### Phase 4: Multi-Tenant Website Chat Widget
- **Step 4.1:** Build `WidgetController` (`/api/widget/{widgetKey}/session` & `/messages`) resolving `business_id` via `widget_key` + IP rate limiting.
- **Step 4.2:** Build `WebWidgetAdapter` and `MessageReceived` Reverb broadcast event.
- **Step 4.3:** Build embeddable `<script data-key="...">` Vanilla JS widget with `localStorage` session persistence and history reload.
- **Testing:** Feature test session restore, rate limiting (>30 req/min), and widget message dispatch to `ProcessIncomingMessageJob`.

### Phase 5: Multi-Tenant Meta Messenger & Instagram Integration
- **Step 5.1:** Build `VerifyMetaSignature` middleware (`X-Hub-Signature-256`) and `MetaWebhookController` (`GET hub.challenge` + `POST` fast `200 OK`).
- **Step 5.2:** Implement multi-tenant channel lookup via `channel_connections` (`external_account_id`), `is_echo` filter, and `mid` deduplication.
- **Step 5.3:** Build `MetaMessengerAdapter`, `MetaInstagramAdapter`, unsupported media fallback, and `ChannelSettings.jsx`.
- **Testing:** Feature tests for signature rejection (`403`), `hub.challenge`, `mid` deduplication, `is_echo` skip, and multi-tenant routing to separate businesses.

### Phase 6: Centralized Dashboard, Human Handover & SaaS Admin
- **Step 6.1:** Build `InboxController` + `LiveInbox.jsx` (Reverb live updates, channel badges, Take Over, Manual Reply, Resume Bot, Close).
- **Step 6.2:** Add race-condition guard in `ProcessIncomingMessageJob` (re-check `status == 'bot_active'` before sending AI reply).
- **Step 6.3:** Build `LeadController` + `LeadManager.jsx` (CRM + CSV export), `AnalyticsController` + `UsageDashboard.jsx`, and `Admin/Tenants.jsx` + `Admin/Plans.jsx`.
- **Testing:** Feature tests for Take Over AI pause, race-condition discard, manual reply routing, CSV export, and Super Admin tenant/plan management.

### Phase 7: Security, Meta App Review & Production Deployment
- **Step 7.1:** Full PHPUnit/Pest regression suite + security audit (encrypted `channel_connections.access_token`, CORS, rate limits).
- **Step 7.2:** VPS setup guide/scripts (Ubuntu + Nginx + PHP 8.2-FPM + SSL + Supervisor for `queue:work` and `reverb:start`) + daily DB backup cron.
- **Step 7.3:** Meta App Review checklist & final SaaS UAT sign-off.
- **Testing:** `php artisan test` passes 100%; Supervisor process restart verified; HTTPS webhook verification passes.
