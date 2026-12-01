# AGENT_RULES.md — `ingvarsoloma-platform`

> **Mandatory operating rules for all coding agents.** Read this first; do not scan unrelated repos or deviate from active milestone scope.

---

## 1. Source of Truth & Architecture

- Follow [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/CONTRACTS.md](docs/CONTRACTS.md), and [docs/EXECUTION_PLAN.md](docs/EXECUTION_PLAN.md) as the authoritative blueprint.
- **Stack:** Vue 3 (`<script setup lang="ts">`) + Vite + TypeScript + Vue Router + Tailwind CSS v4. Keep `ingvarsoloma-platform` strictly decoupled from legacy blog/CV codebases.
- **Single Canonical CV Source:** `public/cv.json` (`CvData` v2.0) is the sole source of truth for the UI, `recruter-agent`, and `/cv.json`.
  - **NEVER** slice JSX (`App.jsx`) with string markers or invoke an LLM just to parse CV data.
  - Preserve `window.__INJECTED_CV_DATA__` deep-merge support on `/cv` for Puppeteer PDF generation.
- **Content & Build Artifacts:** Store all writing as local Markdown files in `src/content/writing/` (zero Firebase). Generate `public/llms.txt` and emit `dist/cv.json` + `dist/llms.txt` on every build.
- **Feature-Flagged AI Match:** Keep `Check Role Fit (AI)` gated by `GET /api/public/match-jd/status` (`PUBLIC_MATCH_ENABLED=false` by default). When disabled or daily quota is exhausted, omit the UI control completely.

---

## 2. Strict Privacy & Data Boundaries (Fail-Closed)

- **Hard Deny-List:** NEVER expose, index into public RAG/Qdrant, commit to `ingvarsoloma-platform`, or return in any API response:
  - `COGNITIVE_PROFILE.md`
  - `.env*`, `secrets/`, `client_secret_*.json`, `*adminsdk*`
  - `data/rpg-skills-data.json` (salary uplift), `data/archive/*`, `vacancies.json`, `dream-vacancies*.json`
  - `roadmap.md`, `ROADMAP_LEAD_ARCHITECT.md`, `week_plan_*.md`, `docs/risk_mitigation_and_development_plan.md`
- **Qdrant Default = Private:** Every chunk defaults to `visibility: "private"`. Only explicitly curated public CV, blueprints, and local `/writing/*.md` content may be tagged `visibility: "public"`.
- **Public API Isolation:** `POST /api/public/match-jd` MUST enforce `{ must: [{ key: "visibility", match: { value: "public" } }] }`, 6,000-char max input, XML prompt-injection delimiters, Turnstile, and daily rate limits.
- **HITL-Only Mutations:** NEVER auto-mutate production `public/cv.json` or Qdrant from background discovery without explicit Telegram Human-in-the-Loop (HITL) approval.

---

## 3. Design & Content Discipline

- **Stitch Design System (`13854877909026903375`):** Strictly use the Swiss Editorial tokens:
  - Fonts: `Inter` + `JetBrains Mono` (`tabular-nums` for dates/metrics).
  - Light (`/cv`): `#FAFAF9` surface, `#FFFFFF` elevated, `#111827` ink, `#0F5132` primary, `#E5E7EB` 1px hairlines.
  - Dark (`/` & `/writing`): `#0A0A0B` surface, `#141417` elevated, `#F4F4F5` ink, `#10B981` primary, `#27272A` 1px hairlines.
  - **Forbidden:** gradients, drop-shadows, backdrop-blur, neon/cyberpunk styling, fake terminals, or skill progress bars.
- **Forced Light Print (`@media print`):** Mandatory `#FFFFFF` background, `#111827` text, `break-inside: avoid` on experience blocks, `print:hidden` on chrome/toggles, fitting cleanly into **2 A4 pages**.
- **Factual Integrity:** Never invent commercial roles, frontend/UI bloat, fake metrics, or unverified language claims (e.g., no `Rust`/`C++` tags).

---

## 4. Token & Context Discipline

- Read **only** the files relevant to the active task and milestone; do not recursively scan entire repositories repeatedly.
- Prefer deterministic scripts, static typechecks, and targeted tests over speculative edits or broad rewrites.
- Keep diffs minimal and scoped to the active milestone. Report concise diffs, exact commands, and concrete verification outcomes.

---

## 5. Verification Gate

- **`ingvarsoloma-platform`:**
  - Build: `pnpm run build` (zero TS/Vite errors).
  - Verify `dist/cv.json` and `dist/llms.txt` exist and are valid.
  - When modifying `/cv` or print styles, verify 2-page A4 forced Light Mode PDF output (port `5175` to avoid `neuro-42` on `5173`).
- **`recruter-agent`:**
  - Keep all `node:test` suites passing: `npm test` (`node --experimental-test-module-mocks --test test/*.test.js`).
  - Never break backward compatibility with `adaptation.js`, `db.js`, `rpgSkillMap.js`, or `resume-pdf.js`.
