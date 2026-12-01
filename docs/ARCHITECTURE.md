# System Architecture — `ingvarsoloma-platform`

> **Status:** Phase 1 Design Blueprint (Updated per Architect Review)  
> **Scope:** Unified personal platform (`ingvarsoloma.dev` on Vue 3 + Vite + Tailwind), `recruter-agent` feature-flagged HTTP API extension, and configurable Git + MicroIndex Discovery loop.

---

## 1. High-Level System Topology

```mermaid
flowchart TB
    subgraph Client["Public Browser & AI Crawlers"]
        Visitor["Recruiter / CTO / Client"]
        Crawler["LLM Agents & Crawlers"]
    end

    subgraph VPS["Hetzner VPS (ubuntu-4gb-nbg1-6 · Existing Caddy 2)"]
        Caddy["lugabus-list-caddy-1 (Caddy 2 · :80/:443)<br/>Auto-TLS · Serves static dist/ (0 MB extra RAM)<br/>Optional reverse proxy for /api/public/*"]
        Static["ingvarsoloma-platform (Vue 3 + Vite + Tailwind)<br/>Routes: /, /cv, /writing, /writing/:slug<br/>Static Artifacts: /cv.json, /llms.txt<br/>Forced Light @media print (2-page A4)"]
    end

    subgraph Backend["recruter-agent Backend (Node.js ESM · Local / Dedicated Node)"]
        API["Dedicated HTTP API Server (src/api/server.js)<br/>Port 3001 (Isolated from cluster-vacancies.js)"]
        StatusRoute["GET /api/public/match-jd/status<br/>• Feature flag (PUBLIC_MATCH_ENABLED)<br/>• Global + IP daily budget check<br/>• If false -> UI hides widget completely"]
        PubRoute["POST /api/public/match-jd<br/>• Private preview gate (X-Preview-Token) initially<br/>• 6k char cap & Turnstile verify<br/>• Prompt-injection delimiter armor<br/>• Gemini Structured JSON Output"]
        IntRoute["POST /api/internal/discovery-delta<br/>• Loopback 127.0.0.1 only<br/>• Bearer INTERNAL_API_TOKEN<br/>• Diffs vs cv.json, Qdrant & PG vacancies"]
        Bot["Telegraf Bot (src/bot/index.js)<br/>• Passive Lead Alert (score > 75%)<br/>• HITL Proposal Cards:<br/>  [Add to CV + Qdrant] [Create Task] [Ignore]"]
        Adapt["Adaptation & PDF Pipeline<br/>• adaptation.js (writes public/cv.json on vacancy/* branch)<br/>• resume-pdf.js (Vite :5175 + Puppeteer /cv @media print)"]
    end

    subgraph Data["Data & Vector Stores (Docker Compose)"]
        PG[("PostgreSQL (recruiter_db)<br/>vacancies, documents (+visibility),<br/>jobs, indexing_cache, discovery_proposals")]
        QdrantPub[("Qdrant: document_chunks<br/>filter: visibility == 'public'<br/>(CV, Public Blueprints, Local Markdown Blog)")]
        QdrantPriv[("Qdrant: document_chunks & vacancies<br/>filter: visibility == 'private' | none<br/>(Cognitive Profile, Archive, Market)")]
    end

    subgraph LocalDev["Local Workstation (Configurable Discovery Loop)"]
        TargetCfg["discovery-targets.json<br/>User-defined project registry<br/>(path, enabled, excludeGlobs)"]
        MicroIndex["MicroIndex MCP / LanceDB<br/>(cAST symbols & docs)"]
        Discovery["Global Agent Skill + Thin Collector CLI<br/>• Collects git log delta & enforces Deny-List<br/>• Agent/MicroIndex synthesizes impact<br/>• POSTs compact JSON diff"]
    end

    Visitor --> Caddy --> Static
    Crawler -->|GET /llms.txt, /cv.json| Caddy
    Static -->|"1. Check availability"| StatusRoute
    Static -->|"2. Check Role Fit (AI) Modal<br/>(Only shown if available=true)"| PubRoute
    API --> StatusRoute
    API --> PubRoute
    API --> IntRoute

    PubRoute -->|"Strict visibility='public' filter"| QdrantPub
    PubRoute -->|"If score > 75%"| Bot
    IntRoute --> PG
    IntRoute --> QdrantPriv
    IntRoute -->|"HITL Proposal"| Bot

    Bot -->|"Approved HITL Only"| Adapt
    Bot -->|"Approved HITL Only"| QdrantPub
    Adapt -->|"Git branch + cv.json"| Static

    TargetCfg --> Discovery
    MicroIndex --> Discovery
    Discovery -->|"POST /api/internal/discovery-delta"| IntRoute
```

---

## 2. Subsystem Breakdown

### 2.1 `ingvarsoloma-platform` (Frontend & Static Artifacts)
- **Stack:** **Vue 3** (`<script setup lang="ts">`) + Vite + TypeScript + Vue Router + Tailwind CSS v4 + `lucide-vue-next` + `mermaid` (real SVG rendering for architecture diagrams in `/writing` and Blueprint modals).
- **Why Vue 3:** Aligns with the author's primary frontend stack, maps 1:1 to Stitch HTML/Tailwind templates, and keeps `resume-pdf.js` (`window.__INJECTED_CV_DATA__`) 100% framework-agnostic.
- **Design System:** Strictly derived from Stitch project `13854877909026903375` (**Swiss Editorial Resume**):
  - Fonts: `Inter` (display/headings/body) + `JetBrains Mono` (labels/dates/tags with `tabular-nums`).
  - Zero gradients, zero drop-shadows, zero backdrop-blur; strictly flat `1px` hairlines (`#E5E7EB` light / `#27272A` dark) and asymmetric 12-column grid (3-col metadata / 9-col content).
  - **Dual Editorial Modes:**
    - `/` & `/writing`: Default **Dark Mode** (`#0A0A0B` ground, `#141417` cards, `#F4F4F5` ink, `#10B981` accent) with manual Light/Dark toggle.
    - `/cv`: Default **Light Mode** (`#FAFAF9` warm archival paper, `#FFFFFF` cards, `#111827` ink, `#0F5132` deep forest emerald accent) for print fidelity.
- **Routes & Machine-Readable Endpoints:**
  - `/` — Editorial Home (Availability badge, positioning, 3 Selected Architecture Case Studies, recent Writing notes, conditional `Check Role Fit (AI)` CTA).
  - `/cv` — Interactive Web Resume with **Role Lens** segmented toggle (`architect_presales` | `ai_platform_fde`), **Architecture Blueprints** modal (Mermaid SVG + trade-offs), `Download PDF`, and conditional `Check Role Fit (AI)` modal.
  - `/writing` & `/writing/:slug` — Static **local Markdown** articles migrated from legacy Firebase blog (`src/content/writing/*.md`, version-controlled in Git and indexed into Qdrant with `visibility: "public"`), with syntax highlighting and live Mermaid SVG rendering.
  - `/cv.json` — Canonical public `cvData` JSON file (single source of truth for the Vue UI, `recruter-agent`, and external LLM tools).
  - `/llms.txt` — Generated at build time from `public/cv.json` + `src/content/writing/*.md` frontmatter for AI crawlers and recruiter agents.
- **Print & PDF Fidelity (`@media print`):**
  - Strictly forces Light Mode (`#FFFFFF`/`#FAFAF9` paper, `#111827` ink), hides navigation/toggles/modals (`print:hidden`), respects `window.__INJECTED_CV_DATA__` for `recruter-agent` Puppeteer injection, and fits cleanly onto **2 A4 pages** with `break-inside: avoid` on experience blocks.

### 2.2 VPS Hosting & Infrastructure Constraints (`ubuntu-4gb-nbg1-6`)
- **Static Platform Hosting (Zero RAM Footprint):** The VPS already runs **Caddy 2 (`lugabus-list-caddy-1`)** on ports `80`/`443` alongside 10 other containers (`neuro-42` stack + `cognitive-profile` stack + two PostgreSQL instances + Arize Phoenix) within 4 GB RAM.
  - Serve `ingvarsoloma-platform/dist` directly as static files via Caddy (`file_server` + `try_files {path} /index.html`), adding **0 MB RAM overhead** and zero new Docker containers.
- **Backend Placement:** Do **not** co-locate `recruter-agent` (Node + Qdrant + PostgreSQL + Chromium/Puppeteer) on the 4 GB VPS while the existing 11 containers are running. Run `recruter-agent` locally (or on a dedicated host) and expose only `/api/public/*` via tunnel/proxy once private testing is complete.
- **Port Hygiene:** Avoid port `5173` (used by `neuro-42-laravel.test-1`) for `resume-pdf.js` Vite spawns; default to `CV_DEV_PORT=5175`.

### 2.3 `recruter-agent` Backend API Extension (Feature-Flagged & Quota-Aware)
- **Isolation Decision:** Keep `src/cluster-vacancies.js` (local UMAP/HDBSCAN map + unauthenticated admin endpoints on port `3000`) strictly internal. Introduce a new, dedicated HTTP module at `src/api/server.js` (default port `3001`), launched alongside the Telegram bot from `index.js`.
- **Private Beta / Feature-Flag Rollout:**
  - `PUBLIC_MATCH_ENABLED=false` by default until you finish testing.
  - During private testing, you can unlock the UI via `?preview_fit=<MATCH_PREVIEW_TOKEN>` (stored in `sessionStorage` and sent as `X-Preview-Token` header). Public visitors see nothing.
- **Silent Quota Hiding (`GET /api/public/match-jd/status`):**
  - Returns `{ enabled: boolean, available: boolean }`.
  - Tracks both a **global daily cap** (`GLOBAL_DAILY_MATCH_LIMIT`, e.g. `50/day` to cap Gemini spend) and a **per-IP daily cap** (`IP_DAILY_MATCH_LIMIT`, e.g. `5/day`).
  - When `enabled === false` **or** `available === false` (daily limit reached), the Vue frontend **does not render** the `Check Role Fit (AI)` button or modal at all — keeping the UI clean with zero quota-error banners.
- **Public Endpoint (`POST /api/public/match-jd`):**
  1. **Transport & Validation:** CORS restricted to `https://ingvarsoloma.dev` (+ dev origin), JSON body limit `16 KB`, `jobDescription` capped at **6,000 characters**.
  2. **Abuse Prevention:** Daily global + per-IP rate limits + Cloudflare Turnstile verification (`TURNSTILE_SECRET_KEY`).
  3. **Public-Only RAG Retrieval:** Embeds `jobDescription` (`gemini-embedding-2`, 768-dim) and queries Qdrant `document_chunks` with a mandatory hardcoded filter:
     ```json
     { "must": [{ "key": "visibility", "match": { "value": "public" } }] }
     ```
     Combined with canonical `public/cv.json` and indexed local Markdown blog posts.
  4. **Prompt-Injection Hardening:** Untrusted JD wrapped in `<untrusted_job_description>...</untrusted_job_description>`, strict system instructions, Gemini `responseSchema` Structured JSON Output.
  5. **Passive Lead Alert:** When `matchScore > 75`, asynchronously sends a non-blocking Telegram alert to the owner.
- **Internal Endpoint (`POST /api/internal/discovery-delta`):**
  - Bound to `127.0.0.1` only, authenticated via `Authorization: Bearer <INTERNAL_API_TOKEN>`.
  - Compares incoming project deltas against `cv.json`, Qdrant `document_chunks`, and PostgreSQL `vacancies` (`rpgSkillMap.prioritizeSkills()`).
  - Persists `PENDING` proposals in PostgreSQL `discovery_proposals` and sends Telegram **HITL** cards (`[Add to CV + Qdrant]` / `[Create Task]` / `[Ignore]`).

### 2.4 Configurable Discovery Loop (User-Managed Targets)
- **Target Registry (`discovery-targets.json`):** You explicitly define which local projects are scanned (add/remove/disable any repository at any time without touching code):
  ```json
  {
    "targets": [
      { "id": "neuro42", "path": "/home/ingvar/PhpstormProjects/neuro42", "enabled": true, "excludeGlobs": ["docs/roadmap.md", "docs/week_plan_*.md"] },
      { "id": "recruter-agent", "path": "/home/ingvar/Документи/recruter-agent", "enabled": true, "excludeGlobs": ["COGNITIVE_PROFILE.md", "data/archive/**"] },
      { "id": "gdg-hackathon", "path": "/home/ingvar/PhpstormProjects/gdg-hackathon", "enabled": false, "excludeGlobs": [] }
    ]
  }
  ```
- **Recommended Hybrid Execution:** A thin deterministic collector script (`discovery-collect.js`, enforces Privacy Deny-List + git cursors) paired with a **Global Antigravity Skill** (`portfolio-discovery`) so any project can be summarized with full agent + MicroIndex context without duplicating skills into each repo.

---

## 3. Security & Privacy Boundary (Public RAG vs. Private RAG)

> **Fail-Closed Principle:** Every document and Qdrant chunk defaults to `visibility: "private"`. Only explicitly curated, sanitized artifacts are tagged `visibility: "public"`.

| Boundary | Public Surface (`visibility: "public"`) | Private Surface (`visibility: "private"`) |
| :--- | :--- | :--- |
| **Consumers** | `ingvarsoloma.dev` static build, `/cv.json`, `/llms.txt`, `POST /api/public/match-jd` | Telegram Bot, `cluster-vacancies.js`, `adaptation.js`, `rpgSkillMap.js`, `POST /api/internal/discovery-delta` |
| **Included Data** | • Canonical `public/cv.json`<br/>• Local Markdown `/writing/*.md` articles (migrated from Firebase & indexed to Qdrant)<br/>• Curated public architecture blueprints (HITL-approved) | • `COGNITIVE_PROFILE.md`<br/>• `data/rpg-skills-data.json` (`salaryUplift` & rate strategy)<br/>• `data/vacancies.json`, `dream-vacancies*.json`, `data/archive/*`<br/>• `docs/risk_mitigation_and_development_plan.md`<br/>• `ROADMAP_LEAD_ARCHITECT.md`, `neuro42/docs/roadmap.md`, `week_plan_*.md` |
| **Strictly Excluded Everywhere** | Never indexed in Qdrant or sent to LLMs: `.env*`, `secrets/client_secret_*.json`, `*-firebase-adminsdk-*.json`, OAuth tokens, private keys, raw client PII. | Same — excluded from both Public and Private RAG via hard deny-list globs. |
| **Qdrant Enforcement** | `searchPublicChunks()` hardcodes `{ must: [{ key: "visibility", match: { value: "public" } }] }` + `keyword` payload index on `visibility`. | Internal RAG (`searchRAG`) queries both; untagged legacy chunks are treated as `private`. |
| **Mutation Policy** | **Read-only.** Public API can never write to `cv.json`, Git, Qdrant, or `vacancies`. | **HITL-gated.** `discovery-delta` only creates `PENDING` proposals; `cv.json` & public Qdrant mutate only after Telegram button confirmation. |
