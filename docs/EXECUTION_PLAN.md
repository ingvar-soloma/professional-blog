# Execution Plan — `ingvarsoloma-platform`

> **Status:** Phase 1 Implementation Plan (Updated per Architect Review)  
> **Guardrails:**
>
> - **Vue 3 + Vite + TypeScript + Tailwind CSS v4** (aligned with author's primary frontend stack).
> - Zero manual CSS improvisation: strictly implement tokens & layouts from Stitch project `13854877909026903375`.
> - `Check Role Fit (AI)` ships **hidden by default** (`PUBLIC_MATCH_ENABLED=false`) for private testing and auto-hides whenever daily limits are exhausted.
> - Never auto-mutate production `cv.json` or Qdrant without Telegram HITL confirmation.
> - Keep all 13 existing `recruter-agent` `node:test` suites passing at every milestone.

---

## Milestone 1: Greenfield `ingvarsoloma-platform` (Vue 3) + Stitch Design System + `/cv` + Local Markdown `/writing` + `/llms.txt`

**Goal:** Build the complete static Vue 3 platform in `/home/ingvar/PhpstormProjects/ingvarsoloma-platform` (deployable directly via existing VPS Caddy 2 with 0 MB extra RAM), featuring Swiss Editorial Light/Dark modes, Role Lens CV with 2-page A4 `@media print`, Firebase-free local Markdown articles with Mermaid SVG rendering, and `/cv.json` + `/llms.txt`.

### Files to Create

- **Project Scaffold & Config:**
  - `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` (`Inter` + `JetBrains Mono`)
  - `src/index.css` — Exact Stitch Tailwind v4 `@theme` color, typography, spacing, radius, and `@media print` rules (forced Light Mode, `A4`, `break-inside: avoid`, `print:hidden`).
- **Canonical Data & Build Scripts:**
  - `public/cv.json` — Clean, factual `CvData` v2.0 populated from `OLD_CV` + Role Lenses (`architect_presales`, `ai_platform_fde`) + 3 `ArchitectureBlueprint` entries.
  - `src/types/cv.ts` — TypeScript interfaces matching `docs/CONTRACTS.md`.
  - `src/content/writing/*.md` — Migrated articles from `OLD_BLOG/dist/blog/*/index.html` stored as clean local Markdown with YAML frontmatter (zero Firebase dependency, zero `UW-Terminal` chrome, zero outdated `Rust / C++` claims).
  - `scripts/generate-llms-txt.mjs` — Pre-build script generating `public/llms.txt` from `public/cv.json` and `src/content/writing/*.md`.
- **Vue 3 Components & Views (Stitch-faithful):**
  - `src/router/index.ts` — Routes: `/`, `/cv`, `/writing`, `/writing/:slug`.
  - `src/composables/useTheme.ts`, `src/composables/useCvData.ts` (handles `window.__INJECTED_CV_DATA__` deep-merge + `?lens=` query param).
  - `src/components/AppHeader.vue`, `src/components/AppFooter.vue`
  - `src/components/MermaidDiagram.vue` — Real SVG rendering via `mermaid` (auto-themed Light/Dark, forced Light in print).
  - `src/components/BlueprintModal.vue` — Architecture Blueprint viewer (Mermaid SVG + trade-offs + stack).
  - `src/components/RoleFitModal.vue` — Stitch Screen 3 UI (hidden by default unless `status.enabled && status.available` or private preview token active).
  - `src/views/HomeView.vue` — Dark-first Editorial Home (`/`).
  - `src/views/CvView.vue` — Light-first Web Resume (`/cv`) with Role Lens tabs and `window.print()` PDF export.
  - `src/views/WritingListView.vue` & `src/views/WritingPostView.vue` — `/writing` & `/writing/:slug` rendered from local Markdown + syntax highlighting + Mermaid SVG.

### Verification Commands (User / CI)

```bash
cd /home/ingvar/PhpstormProjects/ingvarsoloma-platform
pnpm install
pnpm run build
ls -lh dist/cv.json dist/llms.txt
# Preview locally on port 5175 (avoids neuro-42 port 5173)
pnpm preview --port 5175
```

### Definition of Done

- `pnpm run build` succeeds with zero Vue/TypeScript/Vite errors.
- All routes (`/`, `/cv`, `/writing`, `/writing/:slug`, `/cv.json`, `/llms.txt`) render cleanly in Light & Dark modes matching Stitch tokens.
- `/cv` switches cleanly between `architect_presales` and `ai_platform_fde` lenses and prints to **exactly 2 A4 pages** in forced Light Mode.
- `Check Role Fit (AI)` button is **not rendered** in production build by default.
- Static `dist/` is ready to be served directly by existing VPS `lugabus-list-caddy-1` (`Caddyfile` snippet provided).

---

## Milestone 2: Re-Wire `recruter-agent` to `ingvarsoloma-platform/public/cv.json`

**Goal:** Eliminate fragile `App.jsx` string-slicing and LLM-based CV extraction in `recruter-agent`, pointing `db.js`, `adaptation.js`, `rpgSkillMap.js`, and `resume-pdf.js` cleanly to `public/cv.json` and `/cv` (port `5175`).

### Files to Modify (in `/home/ingvar/Документи/recruter-agent`)

- `src/config/env.js`:
  - Add `CV_DATA_FILE` (default: `path.join(CV_PORTFOLIO_PATH, 'public/cv.json')`), `CV_ROUTE_PATH` (`/cv`), `CV_DEV_PORT` (`5175`), and `CV_REPO_URL`.
- `src/db.js`:
  - Update `getResumeData()` and `getResumeEmbedding()` to read `CV_DATA_FILE` directly via `JSON.parse()` (zero Gemini extraction call).
- `src/services/adaptation.js`:
  - Read/write `public/cv.json` directly on `vacancy/<company>` branch; archive `resume_data.json`, `cover_letter.md`, `analysis.json`, `meta.json`.
- `src/services/rpgSkillMap.js`:
  - Update `saveAndCompileRpgSkills()` to write compiled updates cleanly to `public/cv.json` (with timestamped backup in `data/backups/`).
- `src/services/resume-pdf.js`:
  - Default `cvUrl` to `http://127.0.0.1:5175/cv`, keep `window.__INJECTED_CV_DATA__` injection, remove legacy `bicyclist-visible` localStorage hack.
- `docker-compose.yml` & `.env.example`:
  - Update `CV_PORTFOLIO_HOST_PATH` default to `/home/ingvar/PhpstormProjects/ingvarsoloma-platform`.
- `test/adaptation.test.js` (new) + update `test/db.test.js`, `test/resume-pdf.test.js`, `test/rpgSkillMap.test.js`.

### Verification Commands (User / CI)

```bash
cd /home/ingvar/Документи/recruter-agent
npm test
node test-pdf.js
```

### Definition of Done

- All 13 existing `node:test` suites + new `adaptation.test.js` pass.
- `getResumeData()` loads `ingvarsoloma-platform/public/cv.json` in <5ms with zero Gemini API calls.
- `generateTailoredPdf()` injects `window.__INJECTED_CV_DATA__` into `/cv` and outputs a valid 2-page A4 Light Mode PDF.

---

## Milestone 3: Private-Beta Match API (`GET /status` + `POST /api/public/match-jd`) + Public Qdrant Indexing

**Goal:** Stand up the isolated HTTP API server in `recruter-agent`, index `public/cv.json` + local Markdown `/writing/*.md` into Qdrant with `visibility: "public"`, implement feature-flag + silent daily quota hiding, and wire the Vue `RoleFitModal.vue` for private testing before public launch.

### Files to Create / Modify

- **In `/home/ingvar/Документи/recruter-agent`:**
  - `src/db/pgDb.js`: Add `visibility VARCHAR(20) NOT NULL DEFAULT 'private'` column to `documents`.
  - `src/db/qdrantDb.js`: Add `visibility = 'private'` payload, `keyword` payload index on `visibility`, and `searchPublicChunks()` helper.
  - `src/services/rag/ragEngine.js`: Support `visibility` parameter in `indexDocument()` and `visibilityFilter` in `searchRAG()`.
  - `src/services/publicMatch.js` (new): Validation (50–6,000 chars), XML prompt-injection armor, public-only RAG + `cv.json`, Gemini Structured JSON Output, async Telegram alert when `matchScore > 75`.
  - `src/api/middleware/rateLimit.js` (new): Global daily cap (`GLOBAL_DAILY_MATCH_LIMIT`) + per-IP daily cap (`IP_DAILY_MATCH_LIMIT`) with `isQuotaAvailable(ip)` check.
  - `src/api/middleware/turnstile.js` (new).
  - `src/api/server.js` (new): Dedicated HTTP server (`API_PORT=3001`) mounting:
    - `GET /api/public/match-jd/status` (returns `{ enabled, available }`, supports `X-Preview-Token` bypass when `PUBLIC_MATCH_ENABLED=false`).
    - `POST /api/public/match-jd` (requires `PUBLIC_MATCH_ENABLED=true` OR valid `X-Preview-Token`).
  - `index.js`: Start HTTP API server alongside Telegraf bot.
  - `scripts/index-public-knowledge.js` (new): Indexes `ingvarsoloma-platform/public/cv.json` + all local Markdown files in `ingvarsoloma-platform/src/content/writing/*.md` into Qdrant with `visibility: "public"`.
  - `test/publicMatch.test.js` (new): Tests feature-flag gating, daily quota hiding, 6k char cap, Turnstile rejection, `visibility: "public"` Qdrant filter, and Telegram alert threshold.
- **In `/home/ingvar/PhpstormProjects/ingvarsoloma-platform`:**
  - `src/composables/useRoleFit.ts` & `src/components/RoleFitModal.vue`: Check `/api/public/match-jd/status` on load (supporting `?preview_fit=<token>`), hide CTA completely if `!enabled || !available`, and wire live API evaluation.

### Verification Commands (User / CI)

```bash
cd /home/ingvar/Документи/recruter-agent
npm test
node scripts/index-public-knowledge.js

# Verify hidden by default for public callers
curl -s http://127.0.0.1:3001/api/public/match-jd/status | jq .

# Verify unlocked with your private preview token
curl -s -H "X-Preview-Token: $MATCH_PREVIEW_TOKEN" \
  http://127.0.0.1:3001/api/public/match-jd/status | jq .
```

### Definition of Done

- Public callers receive `{ "enabled": false, "available": false }` and see **zero** AI Match UI until you flip `PUBLIC_MATCH_ENABLED=true`.
- Once enabled, exhausting the global or IP daily cap causes `/status` to return `available: false` and completely hides the feature in the UI.
- Both `public/cv.json` and all migrated local Markdown blog posts are indexed in Qdrant with `visibility: "public"`; private chunks are never queried.

---

## Milestone 4: Configurable Discovery Loop (Target Registry + Thin Collector + Global Skill + Telegram HITL)

**Goal:** Enable user-controlled discovery across any projects listed in `discovery-targets.json`, combining a deterministic Privacy Deny-List collector with a Global Antigravity Skill (or CLI fallback) that sends HITL proposals to Telegram.

### Files to Create / Modify

- **In `/home/ingvar/Документи/recruter-agent`:**
  - `discovery-targets.example.json` (user-managed project registry).
  - `src/db/pgDb.js`: Add `discovery_proposals` table (including `backup_file`, `indexed_doc_id`, `rolled_back_at` for rollback tracking).
  - `src/services/cvBackup.js` (new): Manages timestamped `data/backups/cv-backup-*.json` snapshots, pre-rollback `-pre` safety backups, listing, and safe restoration (`restoreCvBackup`, `rollbackToLatestCvBackup`).
  - `src/services/discoveryDelta.js` (new): Cross-references delta against `cv.json`, Qdrant, and PG `vacancies` (`rpgSkillMap.prioritizeSkills()`), persists `PENDING` proposals, dispatches Telegram HITL cards, and implements HITL-only `applyDiscoveryProposal(id)` + `rollbackDiscoveryProposal(id)`.
  - `src/api/routes/internalDiscovery.js` (new): Loopback + Bearer `INTERNAL_API_TOKEN` handler for `POST /api/internal/discovery-delta`.
  - `src/bot/index.js` & `src/bot/handlers.js`: Register `disc_apply_*`, `disc_rollback_*`, `disc_task_*`, `disc_ignore_*`, `/rollback` (`/rollback_cv`), `cv_rb_latest`, and `cv_rb_*` callback handlers.
  - `src/cli/discovery-collect.js` (new): Reads `discovery-targets.json` (supports `--project <id>` or `--all` and `--dry-run`), extracts `git log <cursor>..HEAD`, enforces hard Privacy Deny-List, outputs sanitized JSON delta (consumable either directly via `--post` or by the Global Skill).
  - `test/discoveryDelta.test.js` (new): Tests configurable target loading, Privacy Deny-List filtering, Bearer auth (`401`), HITL apply/ignore/rollback transitions, and `cvBackup.js` restore safety.
- **Global Antigravity Skill:**
  - `~/.gemini/antigravity/skills/portfolio-discovery/SKILL.md` (new): Invokes `discovery-collect.js`, enriches changed files via MicroIndex MCP with architectural context, previews sanitized highlights, and POSTs to `POST /api/internal/discovery-delta`.

### Verification Commands (User / CI)

```bash
cd /home/ingvar/Документи/recruter-agent
npm test
node src/cli/discovery-collect.js --project neuro42 --dry-run
```

### Definition of Done

- Adding/removing/disabling a project only requires editing `discovery-targets.json` (zero code changes).
- `--dry-run` confirms zero private files (`COGNITIVE_PROFILE.md`, `.env`, `secrets/`, `roadmap.md`, `firebase-adminsdk`) appear in outbound payloads.
- Telegram HITL buttons (`[Add to CV + Qdrant]` / `[Create Task]` / `[Ignore]`) and fast Telegram rollback (`[↩️ Відкотити зміни]` + `/rollback` version picker over `data/backups/cv-backup-*.json`) work end-to-end; all `recruter-agent` tests pass.
