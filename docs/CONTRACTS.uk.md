# Контракти API та даних — `ingvarsoloma-platform`

> **Статус:** Специфікація контрактів Фази 1 (очікує на затвердження)  
> **Гарантія зворотної сумісності:** `cvData` є строгим надмножеством (superset) застарілого `cv-portfolio/src/App.jsx`, щоб модулі `recruter-agent` (`adaptation.js`, `db.js`, `rpgSkillMap.js`, `resume-pdf.js`) продовжували працювати без порушення жодного з 13 наявних наборів тестів `node:test`.

---

## 1. Канонічна схема `cvData` (`public/cv.json`)

### 1.1 TypeScript-інтерфейс

```ts
export type RoleLensId = 'architect_presales' | 'ai_platform_fde';

export interface CvBadge {
  text: string;
  color?: 'indigo' | 'emerald' | 'blue' | 'default';
}

export interface CvHeader {
  name: string;
  title: string;                // Базовий / резервний заголовок (використовується у legacy adaptation.js)
  location: string;
  availability?: string;        // напр. "Available for B2B & Advisory"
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
  isProof?: boolean;            // Збережено для сумісності з rpgSkillMap.js
  lenses?: RoleLensId[];        // Опціональний тег лінзи; якщо не вказано — показується в усіх лінзах
}

export interface CvExperience {
  id?: string;
  role: string;
  company: string;
  location: string;
  date: string;                 // напр. "2024 – Present"
  domainTags?: string[];        // напр. ["AI ARCHITECTURE", "PRESALES", "MCP"]
  achievements: CvAchievement[];
}

export interface CvProject {
  id?: string;
  title: string;
  domainLabel?: string;         // напр. "AGENTIC WORKFLOW" (верхній mono-sm підпис Stitch)
  desc: string;
  url?: string;
  tags: string[];
  blueprintId?: string;         // Пов'язує картку із записом ArchitectureBlueprint
}

export interface ArchitectureBlueprint {
  id: string;
  title: string;
  domainLabel: string;          // напр. "MCP · TOOL ROUTING"
  summary: string;
  mermaidDiagram: string;       // Вихідний код Mermaid flowchart/sequence для рендерингу в SVG
  tradeOffs: string[];          // Лаконічні архітектурні компроміси та обмеження
  metrics?: string[];           // Кількісні результати (tabular-nums)
  stack: string[];
  repoUrl?: string;
  lenses?: RoleLensId[];
}

export interface RoleLensConfig {
  id: RoleLensId;
  label: string;                // напр. "Solutions Architect & Presales"
  shortLabel: string;           // напр. "SA & Presales Lens"
  headline: string;             // Перевизначає header.title, коли лінза активна
  summary: string[];            // Перевизначає верхній summary, коли лінза активна
  featuredSkillCategories: string[]; // Пріоритетний порядок ключів skills
  highlightedBlueprintIds: string[];
}

export interface CvData {
  schemaVersion: '2.0';
  updatedAt: string;            // Мітка часу ISO-8601
  header: CvHeader;
  summary: string[];            // Базове резюме (2 абзаци; збережено для adaptation.js)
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
   * @deprecated Залишено опціональним для зворотної сумісності зі старим adaptation.js.
   * Не рендериться в новому макеті Swiss Editorial /cv.
   */
  cognitiveProfile?: Array<{
    title: string;
    icon: string;               // Чистий рядок ("Network" | "Box" | "MessageSquare" | "Keyboard")
    desc: string;
  }>;
}
```

### 1.2 Примітки щодо зворотної сумісності для `recruter-agent`
1. **Жодних посилань на JSX/компоненти:** поля `icon` є звичайними рядками (ніколи не неекранованими ідентифікаторами React), що дозволяє робити `JSON.parse(await fs.readFile(CV_JSON_PATH, 'utf-8'))` безпосередньо в `src/db.js` — усуваючи повільний крок витягування через Gemini у `getResumeData()` і `getResumeEmbedding()`.
2. **`AdaptationAgent` (`src/services/adaptation.js`)** змінює `header.title`, `summary`, `skills` та `experience[].achievements`, зберігаючи без змін `roleLenses`, `blueprints`, `education` та `languages`.
3. **Ін'єкція під час виконання (`src/services/resume-pdf.js`):** сторінка `/cv` зчитує `window.__INJECTED_CV_DATA__` через deep-merge поверх `public/cv.json` (а також приймає опціональний query-параметр `?lens=architect_presales|ai_platform_fde`).

---

## 2. Публічний API: `POST /api/public/match-jd`

Оцінює опис вакансії (Job Description) відвідувача у порівнянні з **публічним** CV Ігоря Солом'яного та **публічними** чанками доказів у Qdrant за допомогою Gemini Structured JSON Output.

### 2.1 Запит (Request)

- **Ендпоінт:** `POST /api/public/match-jd`
- **Заголовки:**
  - `Content-Type: application/json`
  - `Origin: https://ingvarsoloma.dev` (перевіряється CORS)
- **Ліміт запитів (Rate Limit):** `10 req / hour / IP` (повертає `429 Too Many Requests` із заголовком `Retry-After`).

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
      "description": "Сирий опис вакансії або бриф проєкту, вставлений рекрутером/CTO."
    },
    "roleLens": {
      "type": "string",
      "enum": ["architect_presales", "ai_platform_fde", "auto"],
      "default": "auto",
      "description": "Опціональна підказка лінзи; 'auto' дозволяє оцінювачу обрати найсильніше позиціонування."
    },
    "turnstileToken": {
      "type": "string",
      "minLength": 1,
      "description": "Токен перевірки Cloudflare Turnstile."
    }
  }
}
```

### 2.2 Відповідь (`200 OK`)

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
    "matchScore": {
      "type": "integer",
      "minimum": 0,
      "maximum": 100
    },
    "verdict": {
      "type": "string",
      "enum": ["STRONG_FIT", "CONDITIONAL_FIT", "LOW_FIT"]
    },
    "verdictLabel": {
      "type": "string",
      "description": "Коротка мітка для UI-бейджа, напр. 'STRONG FIT — B2B / ADVISORY'."
    },
    "executiveSummary": {
      "type": "string",
      "maxLength": 500,
      "description": "Відверта архітектурна оцінка відповідності на 2–3 речення."
    },
    "recommendedLens": {
      "type": "string",
      "enum": ["architect_presales", "ai_platform_fde"]
    },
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
          "sourceRef": {
            "type": "string",
            "description": "Посилання на публічний артефакт, напр. 'CV · Recruter Agent' або 'Blueprint · np42.dev'."
          }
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
          "mitigation": {
            "type": "string",
            "description": "Прагматичний шлях швидкого занурення або чесна межа компетенції."
          }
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

### 2.3 Відповіді з помилками
- `400 Bad Request`: Помилка валідації (`jobDescription` < 50 або > 6 000 символів, невалідний JSON).
- `403 Forbidden`: Перевірка Cloudflare Turnstile не пройдена.
- `429 Too Many Requests`: Перевищено ліміт запитів з IP (`{ "error": "RATE_LIMITED", "retryAfterSeconds": 3600 }`).
- `503 Service Unavailable`: Таймаут Gemini / Qdrant (безпечне загальне повідомлення, без stack trace).

### 2.4 Побічний ефект (Сповіщення про пасивний лід)
- Якщо `matchScore > 75`: fire-and-forget сповіщення в Telegram власнику з `matchScore`, `verdictLabel`, визначеною назвою ролі/доменом, топ-2 `evidenceMatches` та очищеним фрагментом JD на 300 символів. Ніколи не блокує HTTP-відповідь.

---

## 3. Внутрішній API: `POST /api/internal/discovery-delta`

Приймає компактні дельти Git + MicroIndex від локального CLI `discovery-sync`, оцінює новизну відносно `cv.json`, Qdrant і ринкових `vacancies` та ставить у чергу HITL-пропозиції в Telegram.

### 3.1 Запит (Request)

- **Ендпоінт:** `POST /api/internal/discovery-delta`
- **Мережева прив'язка:** лише `127.0.0.1` (ніколи не проксується публічно).
- **Заголовки:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <INTERNAL_API_TOKEN>`

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "InternalDiscoveryDeltaRequest",
  "type": "object",
  "additionalProperties": false,
  "required": ["runId", "scannedAt", "repos"],
  "properties": {
    "runId": { "type": "string", "format": "uuid" },
    "scannedAt": { "type": "string", "format": "date-time" },
    "repos": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "required": ["name", "branch", "fromSha", "toSha", "commits", "microindexHighlights"],
        "properties": {
          "name": { "type": "string", "enum": ["neuro42", "recruter-agent", "gdg-hackathon"] },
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
          "microindexHighlights": {
            "type": "array",
            "maxItems": 30,
            "items": {
              "type": "object",
              "required": ["filePath", "symbolType", "symbolName", "summary"],
              "properties": {
                "filePath": { "type": "string" },
                "symbolType": { "type": "string" },
                "symbolName": { "type": "string" },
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

### 3.2 Відповідь (`200 OK`)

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
          "repo",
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
          "repo": { "type": "string" },
          "category": { "type": "string", "enum": ["cv_achievement", "cv_skill", "blueprint_update", "blog_topic"] },
          "title": { "type": "string" },
          "rationale": { "type": "string" },
          "marketDemandCount": {
            "type": "integer",
            "description": "Кількість активних вакансій у PG, що вимагають цю навичку (з rpgSkillMap)."
          },
          "suggestedCvPatch": {
            "type": ["object", "null"],
            "description": "Цільовий шлях і запропоноване доповнення до public/cv.json."
          },
          "suggestedPublicChunk": {
            "type": ["string", "null"],
            "description": "Очищений фрагмент тексту для векторизації в Qdrant із visibility='public' після схвалення."
          },
          "status": { "type": "string", "enum": ["PENDING"] }
        }
      }
    }
  }
}
```

### 3.3 Контракт callback-дій Telegram HITL
Для кожної пропозиції зі статусом `PENDING` `recruter-agent` надсилає inline-клавіатуру з такими `callback_data`:
- `disc_apply_<proposalId>` -> `[Add to CV + Qdrant]`: валідує JSON-схему, оновлює `cv.json` (створює резервну копію/git diff), додає/оновлює `suggestedPublicChunk` у Qdrant (`visibility: "public"`), позначає пропозицію як `APPLIED`.
- `disc_task_<proposalId>` -> `[Create Task]`: записує подальшу задачу в PostgreSQL `jobs` / `discovery_proposals` (`status: 'TASK_CREATED'`).
- `disc_ignore_<proposalId>` -> `[Ignore]`: назавжди позначає пропозицію як `IGNORED`.
