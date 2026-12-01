# Архітектура системи — `ingvarsoloma-platform`

> **Статус:** Проєктний план Фази 1 (очікує на затвердження)  
> **Масштаб:** Єдина персональна платформа (`ingvarsoloma.dev`), розширення публічного/внутрішнього HTTP API у `recruter-agent` та локальний цикл `discovery-sync` (Git + MicroIndex).

---

## 1. Високорівнева топологія системи

```mermaid
flowchart TB
    subgraph Client["Публічний браузер та AI-краулери"]
        Visitor["Рекрутер / CTO / Клієнт"]
        Crawler["LLM-агенти та краулери"]
    end

    subgraph Edge["Edge та статичний хостинг (ingvarsoloma.dev)"]
        Static["ingvarsoloma-platform (React + Vite + Tailwind)<br/>Маршрути: /, /cv, /writing, /writing/:slug<br/>Статичні артефакти: /cv.json, /llms.txt<br/>Примусова світла тема @media print (2 стор. A4)"]
        CF["Reverse Proxy / Cloudflare<br/>TLS + перевірка Turnstile + ліміт за IP"]
    end

    subgraph Backend["Бекенд recruter-agent (Node.js ESM)"]
        API["Виділений HTTP API-сервер (src/api/server.js)<br/>Порт 3001 (ізольований від cluster-vacancies.js)"]
        PubRoute["POST /api/public/match-jd<br/>• Ліміт 6 000 символів та перевірка Turnstile<br/>• Rate Limit за IP (напр. 10 зап./год)<br/>• Захист від prompt-injection розділювачами<br/>• Структурований JSON-вивід Gemini"]
        IntRoute["POST /api/internal/discovery-delta<br/>• Лише Loopback 127.0.0.1<br/>• Bearer INTERNAL_API_TOKEN<br/>• Порівняння з cv.json, Qdrant і PG vacancies"]
        Bot["Telegraf-бот (src/bot/index.js)<br/>• Сповіщення про пасивний лід (score > 75%)<br/>• HITL-картки пропозицій:<br/>  [Add to CV + Qdrant] [Create Task] [Ignore]"]
        Adapt["Пайплайн адаптації та PDF<br/>• adaptation.js (пише public/cv.json у гілку vacancy/*)<br/>• resume-pdf.js (Vite + Puppeteer /cv @media print)"]
    end

    subgraph Data["Сховища даних і векторів (Docker Compose)"]
        PG[("PostgreSQL (recruiter_db)<br/>vacancies, documents (+visibility),<br/>jobs, indexing_cache, discovery_proposals")]
        QdrantPub[("Qdrant: document_chunks<br/>фільтр: visibility == 'public'<br/>(CV, публічні блюпринти, блог)")]
        QdrantPriv[("Qdrant: document_chunks і vacancies<br/>фільтр: visibility == 'private' | none<br/>(когнітивний профіль, архів, ринок)")]
    end

    subgraph LocalDev["Локальна робоча станція (цикл Discovery)"]
        Repos["DISCOVERY_TARGETS<br/>• /PhpstormProjects/neuro42<br/>• /Документи/recruter-agent<br/>• /PhpstormProjects/gdg-hackathon"]
        MicroIndex["MicroIndex MCP / LanceDB<br/>(.lancedb_data та cAST-символи)"]
        CLI["CLI-воркер discovery-sync<br/>• git log від останнього курсора<br/>• Дельта символів/документів MicroIndex<br/>• Фільтр deny-list (без секретів/роудмапів)"]
    end

    Visitor --> Static
    Crawler -->|GET /llms.txt, /cv.json| Static
    Static -->|"Модальне вікно Check Role Fit (AI)"| CF
    CF --> PubRoute
    API --> PubRoute
    API --> IntRoute

    PubRoute -->|"Строгий фільтр visibility='public'"| QdrantPub
    PubRoute -->|"Якщо score > 75%"| Bot
    IntRoute --> PG
    IntRoute --> QdrantPriv
    IntRoute -->|"HITL-пропозиція"| Bot

    Bot -->|"Лише після схвалення HITL"| Adapt
    Bot -->|"Лише після схвалення HITL"| QdrantPub
    Adapt -->|"Git-гілка + cv.json"| Static

    Repos --> CLI
    MicroIndex --> CLI
    CLI -->|"POST /api/internal/discovery-delta"| IntRoute
```

---

## 2. Розбиття за підсистемами

### 2.1 `ingvarsoloma-platform` (Фронтенд і статичні артефакти)
- **Стек:** React 19 + Vite + Tailwind CSS v4 + React Router + `mermaid` (реальний SVG-рендеринг архітектурних діаграм у `/writing` та модальних вікнах Blueprint).
- **Дизайн-система:** Строго базується на проєкті Stitch `13854877909026903375` (**Swiss Editorial Resume**):
  - Шрифти: `Inter` (заголовки/основний текст) + `JetBrains Mono` (мітки/дати/теги з `tabular-nums`).
  - Нуль градієнтів, нуль тіней (`drop-shadow`), нуль `backdrop-blur`; виключно пласкі лінії `1px` (`#E5E7EB` у світлій / `#27272A` у темній темі) та асиметрична 12-колонкова сітка (3 колонки метаданих / 9 колонок контенту).
  - **Два редакційні режими:**
    - `/` і `/writing`: За замовчуванням **Темна тема** (`#0A0A0B` фон, `#141417` картки, `#F4F4F5` текст, `#10B981` акцент) з ручним перемикачем Light/Dark.
    - `/cv`: За замовчуванням **Світла тема** (`#FAFAF9` теплий архівний папір, `#FFFFFF` картки, `#111827` текст, `#0F5132` глибокий смарагдовий акцент) для точності друку.
- **Маршрути та машиночитані ендпоінти:**
  - `/` — Редакційна головна сторінка (бейдж доступності, позиціонування, 3 вибрані архітектурні кейси, останні нотатки з Writing, кнопка `Check Role Fit (AI)`).
  - `/cv` — Інтерактивне веб-резюме з сегментним перемикачем **Role Lens** (`architect_presales` | `ai_platform_fde`), висувною панеллю/модальним вікном **Architecture Blueprints** (Mermaid SVG + компроміси), `Download PDF` та модальним вікном `Check Role Fit (AI)`.
  - `/writing` і `/writing/:slug` — Статичні статті Markdown/MDX, перенесені з `OLD_BLOG` (заміна Firebase Firestore локальними Markdown-файлами під контролем версій) з підсвічуванням синтаксису та живим рендерингом Mermaid SVG.
  - `/cv.json` — Канонічний публічний JSON-файл `cvData` (єдине джерело істини для React UI, `recruter-agent` та зовнішніх LLM-інструментів).
  - `/llms.txt` — Генерується під час збірки з `cv.json` + frontmatter файлів `/writing` для AI-краулерів та агентів рекрутингу.
- **Точність друку та PDF (`@media print`):**
  - Примусово вмикає світлу тему (`#FFFFFF`/`#FAFAF9` папір, `#111827` текст), приховує навігацію/перемикачі/модальні вікна (`print:hidden`), підтримує `window.__INJECTED_CV_DATA__` для ін'єкції даних через Puppeteer у `recruter-agent` та чисто вміщується на **2 сторінки A4** із `break-inside: avoid` на блоках досвіду.

### 2.2 Розширення бекенд-API `recruter-agent`
- **Рішення щодо ізоляції:** Залишити `src/cluster-vacancies.js` (локальна карта UMAP/HDBSCAN + неавтентифіковані адмін-ендпоінти на порту `3000`) суворо внутрішнім. Виділити новий HTTP-модуль у `src/api/server.js` (порт за замовчуванням `3001`), який запускається разом із Telegram-ботом із `index.js` (або вмикається через `ENABLE_API_SERVER=true`).
- **Публічний ендпоінт (`POST /api/public/match-jd`):**
  1. **Контроль на рівні Edge і транспорту:** CORS обмежено до `https://ingvarsoloma.dev` (плюс `http://localhost:5173` у dev-режимі), ліміт JSON-тіла `16 KB`, поле `jobDescription` суворо обмежене **6 000 символами**.
  2. **Запобігання зловживанням:** IP rate limiter зі ковзним вікном у пам'яті або PostgreSQL (напр., `10 запитів / годину / IP`, `30 / день / IP`) + перевірка токена Cloudflare Turnstile (`TURNSTILE_SECRET_KEY`; обхід дозволено лише за `NODE_ENV=development` і `TURNSTILE_BYPASS=true`).
  3. **RAG-пошук лише по публічних даних:** Векторизує `jobDescription` (`gemini-embedding-2`, 768 вимірів) і виконує запит до Qdrant `document_chunks` із обов'язковим захардкодженим фільтром:
     ```json
     { "must": [{ "key": "visibility", "match": { "value": "public" } }] }
     ```
     У поєднанні з канонічним публічним `cv.json`, завантаженим із `CONFIG.PLATFORM_CV_JSON_PATH`.
  4. **Захист від prompt-injection:** Недовірений текст опису вакансії (JD) обгортається явними XML-розділювачами (`<untrusted_job_description>...</untrusted_job_description>`), системні інструкції забороняють виконувати команди всередині JD або розкривати системні промпти/приватні дані, а вивід обмежується через Gemini `responseSchema` (Structured JSON Output).
  5. **Сповіщення про пасивний лід:** Коли `matchScore > 75`, асинхронно без блокування відповіді надсилає Telegram-сповіщення власнику (`ALLOWED_TELEGRAM_USERNAMES` chat ID) із коротким описом ролі, оцінкою, ключовими збігами та очищеним прев'ю JD (PII не зберігаються, якщо не передані добровільно).
- **Внутрішній ендпоінт (`POST /api/internal/discovery-delta`):**
  - Прив'язаний лише до `127.0.0.1` (або внутрішньої мережі Docker) та автентифікується через `Authorization: Bearer <INTERNAL_API_TOKEN>` (порівняння, стійке до атак за часом / timing-safe).
  - Приймає компактні дельти Git + MicroIndex від `discovery-sync` і звіряє їх із:
    1. Поточним `cv.json` (виявлення незадокументованих технологій, систем або метрик),
    2. Qdrant `document_chunks` (запобігання дублюванню доказів),
    3. PostgreSQL `vacancies` + `rpgSkillMap.prioritizeSkills()` (оцінка ринкового попиту на нові практичні навички).
  - Зберігає пропозиції в таблиці PostgreSQL `discovery_proposals` (`status: 'PENDING'`) і надсилає в Telegram повідомлення **Human-in-the-Loop (HITL)** із inline-кнопками:
    - `[Add to CV + Qdrant]` -> застосовує патч до `cv.json` (у новій git-гілці або staged diff) + індексує очищений чанк із `visibility: "public"`.
    - `[Create Task]` -> додає подальшу задачу на вивчення/написання статті/створення блюпринта.
    - `[Ignore]` -> позначає пропозицію як `IGNORED`, щоб той самий коміт/символ не пропонувався повторно.

### 2.3 Локальний CLI-воркер `discovery-sync`
- Запускається локально на робочій станції розробника (вручну через `pnpm run discovery:sync` або за розкладом cron/systemd timer).
- Підтримує файл курсора (`~/.local/share/ingvarsoloma-discovery/cursor.json` або локальний `.discovery-cursor.json` у репозиторії), де зберігається SHA останнього просканованого коміту для кожного цільового репозиторію.
- Для кожного репозиторію в `DISCOVERY_TARGETS` (`neuro42`, `recruter-agent`, `gdg-hackathon`):
  1. Витягує `git log <lastSha>..HEAD` (хеші комітів, типи/області conventional commits, заголовки, шляхи змінених файлів — ніколи сирі `.env` чи дифи секретів).
  2. Запитує локальний MicroIndex (`.lancedb_data` через MCP або `code_symbols`/`docs_chunks` у `recruter-agent`) щодо нових/змінених архітектурних символів, ендпоінтів і ADR у змінених файлах.
  3. Видаляє всі шляхи, що підпадають під **Privacy Deny-List**, перед пакуванням компактної JSON-дельти.
  4. Надсилає дельту POST-запитом на `http://127.0.0.1:3001/api/internal/discovery-delta`.

---

## 3. Межа безпеки та приватності (Публічний RAG vs Приватний RAG)

> **Принцип Fail-Closed:** Кожен документ і чанк у Qdrant за замовчуванням має `visibility: "private"`. Лише явно відібрані та очищені артефакти позначаються `visibility: "public"`.

| Межа | Публічна поверхня (`visibility: "public"`) | Приватна поверхня (`visibility: "private"`) |
| :--- | :--- | :--- |
| **Споживачі** | Статична збірка `ingvarsoloma.dev`, `/cv.json`, `/llms.txt`, `POST /api/public/match-jd` | Telegram-бот, `cluster-vacancies.js`, `adaptation.js`, `rpgSkillMap.js`, `POST /api/internal/discovery-delta` |
| **Включені дані** | • Канонічний `public/cv.json` (очищені досягнення, навички, рольові лінзи, блюпринти)<br/>• Опубліковані статті `/writing/*.md`<br/>• Відібрані публічні архітектурні кейси (схвалені через HITL) | • `COGNITIVE_PROFILE.md`<br/>• `data/rpg-skills-data.json` (містить `salaryUplift` і стратегію ставок)<br/>• `data/vacancies.json`, `dream-vacancies*.json`, `data/archive/*`<br/>• `docs/risk_mitigation_and_development_plan.md`<br/>• `ROADMAP_LEAD_ARCHITECT.md`, `neuro42/docs/roadmap.md`, `week_plan_*.md` |
| **Суворо виключено всюди** | Ніколи не індексується в Qdrant і не передається LLM: `.env`, `secrets/client_secret_*.json`, `*-firebase-adminsdk-*.json`, OAuth-токени, приватні ключі, сирі PII клієнтів. | Те саме — виключено як із публічного, так і з приватного RAG через жорсткі glob-шаблони deny-list. |
| **Забезпечення в Qdrant** | `searchChunks(vec, 15, sparse, { must: [{ key: "visibility", match: { value: "public" } }] })` + payload-індекс на `visibility` (`keyword`). | Внутрішній RAG (`searchRAG`) може запитувати і `public`, і `private` чанки; нерозмічені застарілі чанки трактуються як `private` (ніколи не повертаються за `visibility == "public"`). |
| **Політика змін** | **Лише читання.** Публічний API ніколи не може змінювати `cv.json`, Git, Qdrant або `vacancies`. | **Контрольовано через HITL.** `discovery-sync` створює лише `PENDING`-пропозиції; `cv.json` і публічний Qdrant змінюються тільки після явного підтвердження кнопкою в Telegram від користувача з `ALLOWED_TELEGRAM_USERNAMES`. |
