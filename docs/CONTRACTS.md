# API & Data Contracts — `ingvarsoloma-platform`

> **Status:** Phase 1 Contract Specification (Updated per Architect Review)  
> **Backward Compatibility Guarantee:** `cvData` is a strict superset of legacy `cv-portfolio/src/App.jsx` so `recruter-agent` (`adaptation.js`, `db.js`, `rpgSkillMap.js`, `resume-pdf.js`) continues to operate without breaking existing 13 `node:test` suites.

---

## 1. Canonical `cvData` Schema (`public/cv.json`)

### 1.1 TypeScript Interface

```ts
export type RoleLensId = 'architect_presales' | 'ai_platform_fde';

export interface CvBadge {
  text: string;
  color?: 'indigo' | 'emerald' | 'blue' | 'default';
}

export interface CvHeader {
  name: string;
  title: string;                // Default / fallback title (used by legacy adaptation.js)
  location: string;
  availability?: string;        // e.g. "Available for B2B & Advisory"
  email: string;
  linkedin: string;
  github: string;
  blog: string;
  logo?: string;
  favicon?: string;
  badges?: CvBadge[];
}

export interface CvAchievement {
  bold: string;
  text: string;
  highlight?: string;
  isProof?: boolean;            // Preserved for rpgSkillMap.js compatibility
  lenses?: RoleLensId[];        // Optional lens tag; omitted = shown in all lenses
}

export interface CvExperience {
  id?: string;
  role: string;
  company: string;
  location: string;
  date: string;                 // e.g. "2024 – Present"
  domainTags?: string[];        // e.g. ["AI ARCHITECTURE", "PRESALES", "MCP"]
  achievements: CvAchievement[];
}

export interface CvProject {
  id?: string;
  title: string;
  domainLabel?: string;         // e.g. "AGENTIC WORKFLOW" (Stitch mono-sm eyebrow)
  desc: string;
  url?: string;
  tags: string[];
  blueprintId?: string;         // Links card to an ArchitectureBlueprint entry
}

export interface ArchitectureBlueprint {
  id: string;
  title: string;
  domainLabel: string;          // e.g. "MCP · TOOL ROUTING"
  summary: string;
  mermaidDiagram: string;       // Raw Mermaid flowchart/sequence source rendered to SVG
  tradeOffs: string[];          // Concise architectural trade-offs & guardrails
  metrics?: string[];           // Quantified outcomes (tabular-nums)
  stack: string[];
  repoUrl?: string;
  lenses?: RoleLensId[];
}

export interface RoleLensConfig {
  id: RoleLensId;
  label: string;                // e.g. "Solutions Architect & Presales"
  shortLabel: string;           // e.g. "SA & Presales Lens"
  headline: string;             // Overrides header.title when lens is active
  summary: string[];            // Overrides top-level summary when lens is active
  featuredSkillCategories: string[]; // Preferred ordering of skills keys
  highlightedBlueprintIds: string[];
}

export interface CvData {
  schemaVersion: '2.0';
  updatedAt: string;            // ISO-8601 timestamp
  header: CvHeader;
  summary: string[];            // Default summary (2 paragraphs; preserved for adaptation.js)
  roleLenses: Record<RoleLensId, RoleLensConfig>;
  skills: Record<string, string[]>;
  experience: CvExperience[];
  projects: CvProject[];
  blueprints: ArchitectureBlueprint[];
  methodologies: string[];
  education: {
    degree: string;
    university: string;
    date: string;
    desc: string;
  };
  languages: Array<{
    name: string;
    level: string;
  }>;
  /**
   * @deprecated Kept optional for backward compatibility with legacy adaptation.js.
   * Not rendered in the new Swiss Editorial /cv layout.
   */
  cognitiveProfile?: Array<{
    title: string;
    icon: string;               // Pure string ("Network" | "Box" | "MessageSquare" | "Keyboard")
    desc: string;
  }>;
}
```

### 1.2 Backward-Compatibility Notes for `recruter-agent`

1. **No JSX/Component references:** `icon` fields are plain strings, allowing `JSON.parse(await fs.readFile(CV_JSON_PATH, 'utf-8'))` directly in `src/db.js` — eliminating the slow Gemini extraction step in `getResumeData()` and `getResumeEmbedding()`.
2. **`AdaptationAgent` (`src/services/adaptation.js`)** mutates `header.title`, `summary`, `skills`, and `experience[].achievements`, while preserving `roleLenses`, `blueprints`, `education`, and `languages`.
3. **Runtime Injection (`src/services/resume-pdf.js`):** Vue `/cv` reads `window.__INJECTED_CV_DATA__` via deep-merge over `public/cv.json` (and accepts optional `?lens=architect_presales|ai_platform_fde` query param).

---

## 2. Public API: Availability Check & Match Evaluation

### 2.1 `GET /api/public/match-jd/status` (Silent Quota & Feature-Flag Gate)

Called by the Vue frontend on mount. If `enabled === false` OR `available === false`, the UI **omits** the `Check Role Fit (AI)` button completely.

- **Optional Header (Private Testing):** `X-Preview-Token: <MATCH_PREVIEW_TOKEN>` bypasses `PUBLIC_MATCH_ENABLED=false` for owner testing.
- **Response (`200 OK`):**

```json
{
  "enabled": false,
  "available": false
}
```

*(Does not expose exact quota counters or internal limits to public callers.)*

### 2.2 `POST /api/public/match-jd`

- **Headers:**
  - `Content-Type: application/json`
  - `Origin: https://ingvarsoloma.dev` (enforced by CORS)
  - `X-Preview-Token: <MATCH_PREVIEW_TOKEN>` (required while `PUBLIC_MATCH_ENABLED=false`)
- **Limits:**
  - Global daily cap (default `50 req / day`) + per-IP daily cap (default `5 req / day`).
  - When exceeded, `/status` returns `available: false` and `POST` returns `429 Too Many Requests`.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "PublicMatchJdRequest",
  "type": "object",
  "additionalProperties": false,
  "required": ["jobDescription", "turnstileToken"],
  "properties": {
    "jobDescription": {
      "type": "string",
      "minLength": 50,
      "maxLength": 6000,
      "description": "Raw job description or project brief pasted by the recruiter/CTO."
    },
    "roleLens": {
      "type": "string",
      "enum": ["architect_presales", "ai_platform_fde", "auto"],
      "default": "auto"
    },
    "turnstileToken": {
      "type": "string",
      "minLength": 1
    }
  }
}
```

### 2.3 Response (`200 OK`)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "PublicMatchJdResponse",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "matchScore",
    "verdict",
    "verdictLabel",
    "executiveSummary",
    "recommendedLens",
    "recommendedFormat",
    "evidenceMatches",
    "honestGaps",
    "meta"
  ],
  "properties": {
    "matchScore": { "type": "integer", "minimum": 0, "maximum": 100 },
    "verdict": { "type": "string", "enum": ["STRONG_FIT", "CONDITIONAL_FIT", "LOW_FIT"] },
    "verdictLabel": { "type": "string" },
    "executiveSummary": { "type": "string", "maxLength": 500 },
    "recommendedLens": { "type": "string", "enum": ["architect_presales", "ai_platform_fde"] },
    "recommendedFormat": {
      "type": "string",
      "enum": [
        "B2B Full-Time Contract",
        "Fractional Architecture Advisory",
        "Fixed-Scope Discovery & PoC",
        "Not Recommended"
      ]
    },
    "evidenceMatches": {
      "type": "array",
      "minItems": 1,
      "maxItems": 6,
      "items": {
        "type": "object",
        "required": ["requirement", "evidence", "sourceRef"],
        "properties": {
          "requirement": { "type": "string" },
          "evidence": { "type": "string" },
          "sourceRef": { "type": "string" }
        }
      }
    },
    "honestGaps": {
      "type": "array",
      "maxItems": 4,
      "items": {
        "type": "object",
        "required": ["gap", "severity", "mitigation"],
        "properties": {
          "gap": { "type": "string" },
          "severity": { "type": "string", "enum": ["minor", "moderate", "blocker"] },
          "mitigation": { "type": "string" }
        }
      }
    },
    "meta": {
      "type": "object",
      "required": ["evaluatedAt", "publicChunksUsed", "model"],
      "properties": {
        "evaluatedAt": { "type": "string", "format": "date-time" },
        "publicChunksUsed": { "type": "integer", "minimum": 0 },
        "model": { "type": "string" }
      }
    }
  }
}
```

### 2.4 Error Responses

- `400 Bad Request`: Validation failure (`jobDescription` < 50 or > 6,000 chars).
- `403 Forbidden`: Turnstile verification failed or missing `X-Preview-Token` while `PUBLIC_MATCH_ENABLED=false`.
- `429 Too Many Requests`: Daily global or per-IP limit exceeded.
- `503 Service Unavailable`: Upstream Gemini / Qdrant timeout.

---

## 3. Internal API: `POST /api/internal/discovery-delta`

Receives compact Git + MicroIndex / Agent-synthesized deltas for any user-configured project in `discovery-targets.json`.

### 3.1 Target Registry Config (`discovery-targets.json`)

```json
{
  "targets": [
    {
      "id": "neuro42",
      "path": "/home/ingvar/PhpstormProjects/neuro42",
      "branch": "main",
      "enabled": true,
      "excludeGlobs": ["docs/roadmap.md", "docs/week_plan_*.md", "*.env*", "*firebase-adminsdk*"]
    }
  ]
}
```

### 3.2 Request

- **Endpoint:** `POST /api/internal/discovery-delta`
- **Network Binding:** `127.0.0.1` only.
- **Headers:** `Authorization: Bearer <INTERNAL_API_TOKEN>`

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "InternalDiscoveryDeltaRequest",
  "type": "object",
  "additionalProperties": false,
  "required": ["runId", "scannedAt", "source", "repos"],
  "properties": {
    "runId": { "type": "string", "format": "uuid" },
    "scannedAt": { "type": "string", "format": "date-time" },
    "source": { "type": "string", "enum": ["cli", "agent_skill"] },
    "repos": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "required": ["id", "branch", "fromSha", "toSha", "commits", "highlights"],
        "properties": {
          "id": { "type": "string", "minLength": 1, "maxLength": 64, "pattern": "^[a-z0-9_-]+$" },
          "branch": { "type": "string" },
          "fromSha": { "type": ["string", "null"] },
          "toSha": { "type": "string" },
          "commits": {
            "type": "array",
            "maxItems": 50,
            "items": {
              "type": "object",
              "required": ["sha", "date", "subject", "files"],
              "properties": {
                "sha": { "type": "string" },
                "date": { "type": "string", "format": "date-time" },
                "subject": { "type": "string" },
                "files": { "type": "array", "items": { "type": "string" } }
              }
            }
          },
          "highlights": {
            "type": "array",
            "maxItems": 30,
            "items": {
              "type": "object",
              "required": ["filePath", "kind", "title", "summary"],
              "properties": {
                "filePath": { "type": "string" },
                "kind": { "type": "string", "enum": ["symbol", "architecture", "metric", "doc"] },
                "title": { "type": "string" },
                "summary": { "type": "string", "maxLength": 400 }
              }
            }
          }
        }
      }
    }
  }
}
```

### 3.3 Response (`200 OK`)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "InternalDiscoveryDeltaResponse",
  "type": "object",
  "required": ["runId", "proposalsCreated", "proposals"],
  "properties": {
    "runId": { "type": "string", "format": "uuid" },
    "proposalsCreated": { "type": "integer", "minimum": 0 },
    "proposals": {
      "type": "array",
      "items": {
        "type": "object",
        "required": [
          "id",
          "repoId",
          "category",
          "title",
          "rationale",
          "marketDemandCount",
          "suggestedCvPatch",
          "suggestedPublicChunk",
          "status"
        ],
        "properties": {
          "id": { "type": "string", "format": "uuid" },
          "repoId": { "type": "string" },
          "category": { "type": "string", "enum": ["cv_achievement", "cv_skill", "blueprint_update", "blog_topic"] },
          "title": { "type": "string" },
          "rationale": { "type": "string" },
          "marketDemandCount": { "type": "integer" },
          "suggestedCvPatch": { "type": ["object", "null"] },
          "suggestedPublicChunk": { "type": ["string", "null"] },
          "status": { "type": "string", "enum": ["PENDING"] }
        }
      }
    }
  }
}
```

### 3.4 Telegram HITL Callback Contract

- `disc_apply_<proposalId>` -> `[Add to CV + Qdrant]`: validates JSON schema, creates a timestamped backup in `data/backups/`, updates `public/cv.json`, upserts `suggestedPublicChunk` to Qdrant (`visibility: "public"`), stores `backup_file` + `indexed_doc_id`, marks proposal `APPLIED`, and offers a 1-click `[↩️ Відкотити зміни]` (`disc_rollback_<proposalId>`) button.
- `disc_rollback_<proposalId>` -> `[↩️ Відкотити зміни]`: restores `public/cv.json` from `backup_file` (after taking a pre-rollback `-pre` safety snapshot), deletes the indexed document chunks from Qdrant and PostgreSQL `documents`, refreshes CV embeddings, and marks proposal `ROLLED_BACK`.
- `disc_task_<proposalId>` -> `[Create Task]`: records follow-up task in PostgreSQL (`status: 'TASK_CREATED'`).
- `disc_ignore_<proposalId>` -> `[Ignore]`: marks proposal `IGNORED` permanently.
- `/rollback` / `/rollback_cv` / `↩️ Відкат CV`: lists recent `data/backups/cv-backup-*.json` snapshots and applied discovery proposals with 1-tap `cv_rb_latest`, `cv_rb_<fileName>`, or `disc_rollback_<proposalId>` inline actions (plus 1-click undo of the rollback via the `-pre` safety snapshot).
