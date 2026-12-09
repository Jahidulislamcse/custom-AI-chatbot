# Custom AI Chatbot Development Plan (Laravel)

This document outlines the step-by-step plan to build a **Custom AI Chatbot Platform** using the **Laravel** framework (MVC + Service Layer + Queues + WebSockets).

---

## Scope & Core Features
1. **AI-powered automated customer replies (24/7)**
2. **Website, Facebook Messenger & Instagram integration**
3. **Business knowledge base & FAQ training (RAG)**
4. **Automated lead collection (Name, Phone, Email & Inquiry)**
5. **Centralized chat & lead management dashboard**
6. **Conversation history & usage tracking**
7. **Human agent handover & manual reply**
8. **API integration, setup, testing & deployment**

---

## Recommended Laravel Tech Stack
- **Backend Framework:** Laravel 11 / 12 (PHP 8.2+)
- **Admin Dashboard:** Blade + Livewire 3 + Tailwind CSS *(or Inertia.js + React)*
- **Real-Time WebSockets:** **Laravel Reverb** (for live website widget & live agent inbox)
- **Background Queues:** **Laravel Queues** (Redis in production; Database driver for local XAMPP)
- **Database:**
  - *Option A (Recommended):* **PostgreSQL + `pgvector`** (relational data + FAQ vector embeddings in one DB)
  - *Option B (XAMPP Local):* **MySQL** (for relational tables) + **Qdrant** (free Docker/Cloud vector DB for FAQ embeddings)
- **AI Provider:** OpenAI API or Google Gemini API (via Laravel `Http` client or official SDK)
- **Document Parsing:** `smalot/pdfparser` (for PDF knowledge base uploads)

---

## Step-by-Step Development Plan

### Phase 1: Project Initialization & Environment Setup
1. **Create Laravel Project** (in a clean directory, then move docs or init inside `ChatBot`).
2. **Configure `.env`:**
   - Database credentials (`DB_CONNECTION`, `DB_HOST`, `DB_DATABASE`)
   - Queue connection (`QUEUE_CONNECTION=database` locally, `redis` in production)
   - AI keys (`OPENAI_API_KEY` or `GEMINI_API_KEY`, default model)
   - Meta App credentials (`META_APP_ID`, `META_APP_SECRET`, `META_VERIFY_TOKEN`, `META_PAGE_ACCESS_TOKEN`)
3. **Install Core Packages:**
   - `laravel/reverb` (WebSockets for live chat & dashboard)
   - `smalot/pdfparser` (PDF text extraction)
   - Breeze or Jetstream (authentication for admin/agent dashboard)

---

### Phase 2: Database Migrations & Eloquent Models
Create migrations and models for:
1. `users` — Admin and human support agents (with `role`: `admin`, `agent`).
2. `businesses` — Store business name, AI system prompt, welcome message, fallback message, and channel settings.
3. `knowledge_sources` — Uploaded FAQs, text snippets, PDFs, or URLs (`type`, `title`, `status`).
4. `knowledge_chunks` — Split text chunks + embeddings (stored in `pgvector` or synced to Qdrant).
5. `conversations` — Tracks every chat session across `web`, `messenger`, `instagram`, with `status` (`bot_active`, `human_handover`, `closed`) and `assigned_agent_id`.
6. `messages` — Full conversation history (`conversation_id`, `sender_type`: `user`/`bot`/`agent`, `content`, `external_message_id`, `created_at`).
7. `leads` — Captured leads (`conversation_id`, `name`, `phone`, `email`, `inquiry`, `channel`, `status`).
8. `usage_logs` — Token & cost tracking (`conversation_id`, `model`, `prompt_tokens`, `completion_tokens`, `total_tokens`, `estimated_cost`).

---

### Phase 3: Business Knowledge Base & FAQ Training (RAG)
1. **Ingestion Service (`KnowledgeBaseService`):**
   - Accept manual FAQ pairs (Question + Answer), plain text, or PDF uploads.
   - Extract text and split into chunks (~500 tokens each with small overlap).
2. **Embedding Generation (`EmbeddingJob`):**
   - Dispatch a queued job to convert each chunk into a vector embedding via OpenAI/Gemini Embeddings API.
   - Store the vector in `pgvector` or Qdrant.
3. **Semantic Retrieval:**
   - When a customer sends a message, embed the question and fetch the **top 3–5 most relevant chunks** to inject into the AI prompt.

---

### Phase 4: AI Reply Engine, Lead Collection & Usage Tracking
1. **AI Orchestrator (`AiChatService`):**
   - Build the prompt: *Business System Prompt + Retrieved KB Chunks + Last 10–15 Messages*.
   - Call the LLM with **Tool / Function Calling** enabled:
     - `save_lead(name, phone, email, inquiry)` — Instruct the AI to naturally ask for missing lead details and call this tool when collected.
     - `request_human_handover(reason)` — Instruct the AI to call this when the user asks for a human or the bot cannot answer.
2. **Lead Capture:**
   - When `save_lead` is triggered, validate and save/update the `Lead` record in the database.
3. **Usage Tracking:**
   - Read token usage from every LLM API response and insert a record into `usage_logs`.

---

### Phase 5: Omnichannel Integrations (Website, Messenger, Instagram)
Create a unified `ChannelAdapterInterface` with a `sendMessage($recipientId, $text)` method so the core logic is channel-agnostic.

1. **Website Chat Widget:**
   - Create `POST /api/widget/message` and WebSocket channel `chat.{conversation_id}` via **Laravel Reverb**.
   - Build a lightweight embeddable `<script>` widget (Vanilla JS + CSS) that websites can paste before `</body>`.
   - Persist visitor session ID in `localStorage` so history reloads on page refresh.
2. **Facebook Messenger & Instagram (Meta Graph API):**
   - `GET /api/webhooks/meta` — Verify Meta `hub.verify_token` challenge.
   - `POST /api/webhooks/meta` — Verify `X-Hub-Signature-256` HMAC header via middleware.
   - Normalize incoming Messenger and Instagram DM payloads into a standard internal DTO, dispatch `ProcessIncomingMessageJob`, and **return `200 OK` immediately** (prevents Meta webhook timeouts/retries).
   - Send replies back via Meta Graph API (`POST https://graph.facebook.com/v21.0/me/messages`).

---

### Phase 6: Centralized Dashboard & Human Agent Handover
Build the authenticated dashboard using **Blade + Livewire** (or Inertia):
1. **Live Chat Inbox:**
   - List all active conversations from Website, Messenger, and Instagram in one unified view.
   - Real-time updates via **Laravel Echo + Reverb** when new user messages arrive.
2. **Human Handover & Manual Reply:**
   - **Bot ↔ Human Toggle:** Clicking "Take Over" sets `conversations.status = 'human_handover'`, pausing automated AI replies.
   - **Manual Reply:** Agent types a reply → saved to `messages` with `sender_type = 'agent'` → dispatched through the matching `ChannelAdapter` (Web, Messenger, or IG).
   - **Return to Bot:** Clicking "Resume Bot" switches status back to `bot_active`.
3. **Lead Management (CRM):**
   - Filterable table of captured leads (Name, Phone, Email, Inquiry, Channel, Date), status updates (`new`, `contacted`, `qualified`), and CSV export.
4. **Knowledge Base & FAQ Manager:**
   - CRUD UI for FAQs, PDF upload, re-training status, and a **"Test Chatbot"** simulator.
5. **Conversation History & Usage Analytics:**
   - Searchable past conversations and dashboard charts for total chats, leads captured, and token/cost usage.

---

### Phase 7: Testing, Security & Deployment
1. **Security:**
   - Enforce Meta `X-Hub-Signature-256` verification middleware.
   - Rate-limit public widget endpoints (`throttle:30,1`).
   - Role-based access control (`admin` vs `agent`) on dashboard routes.
2. **Testing (PHPUnit / Pest):**
   - Unit tests for chunking, lead tool-call parsing, and handover state transitions.
   - Feature tests with `Http::fake()` mocking OpenAI/Gemini and Meta Graph API webhook payloads.
3. **Meta App Review:**
   - Prepare privacy policy URL, test user screencasts, and submit for `pages_messaging` and `instagram_manage_messages` permissions.
4. **Production Deployment:**
   - Deploy on a Linux VPS (Ubuntu + Nginx + PHP-FPM + SSL/HTTPS via Let's Encrypt — **HTTPS is required by Meta**).
   - Run **Supervisor** to keep `php artisan queue:work` and `php artisan reverb:start` running 24/7.
   - Configure automated daily database backups.
