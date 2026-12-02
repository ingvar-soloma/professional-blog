# План виконання — `ingvarsoloma-platform`

> **Статус:** План реалізації Фази 1 (очікує на затвердження)  
> **Запобіжники (Guardrails):**
>
> - Жодної ручної CSS-імпровізації: суворо впроваджувати токени та макети з проєкту Stitch `13854877909026903375`.
> - Ніколи автоматично не змінювати продакшн-версію `cv.json` або Qdrant без підтвердження через Telegram HITL.
> - На кожному етапі всі 13 наявних наборів тестів `node:test` у `recruter-agent` мають залишатися зеленими.

---

## Етап 1 (Milestone 1): Новий проєкт `ingvarsoloma-platform` + дизайн-система Stitch + `/cv` + `/writing` + `/llms.txt`

**Мета:** Побудувати повну статичну платформу в `/home/ingvar/PhpstormProjects/ingvarsoloma-platform` зі світлою/темною темою Swiss Editorial, резюме з Role Lens та друком `@media print` на 2 сторінки A4, мігрованими Markdown-статтями з реальним рендерингом Mermaid SVG, а також машиночитаними `/cv.json` і `/llms.txt`.

### Файли для створення

- **Каркас проєкту та конфігурація:**
  - `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` (Google Fonts: `Inter` + `JetBrains Mono`)
  - `src/index.css` — точні токени `@theme` Tailwind v4 зі Stitch (кольори, типографіка, відступи, радіуси) та правила `@media print` (примусова світла тема, `A4`, `break-inside: avoid`, `print:hidden`).
- **Канонічні дані та скрипти збірки:**
  - `public/cv.json` — чистий, фактологічний `CvData` v2.0, заповнений на основі `OLD_CV` + Role Lenses (`architect_presales`, `ai_platform_fde`) + 3 записи `ArchitectureBlueprint` (`recruter-agent`, `np42.dev`, `gdg-hackathon` — звірено з даними користувача).
  - `src/types/cv.ts` — TypeScript-інтерфейси, що відповідають `docs/CONTRACTS.md`.
  - `src/content/writing/*.md` — 3 мігровані статті з `OLD_BLOG/dist/blog/*/index.html`, конвертовані в чистий Markdown із YAML frontmatter (прибрано залежність від Firebase, кіберпанк-оболонку `UW-Terminal` та застарілі згадки `Rust / C++`).
  - `scripts/generate-llms-txt.mjs` — передзбірковий скрипт, який генерує `public/llms.txt` із `public/cv.json` та `src/content/writing/*.md`.
- **UI-компоненти та сторінки (відповідно до Stitch):**
  - `src/components/Layout.tsx`, `src/components/ThemeToggle.tsx`
  - `src/components/MermaidDiagram.tsx` — реальний SVG-рендеринг через `mermaid` (автоматична тема Light/Dark, примусова світла тема під час друку).
  - `src/components/BlueprintModal.tsx` — переглядач Architecture Blueprint (Mermaid SVG + компроміси + стек).
  - `src/components/RoleFitModal.tsx` — UI-оболонка зі Stitch Screen 3 (підключена до mock/preview-стану в M1 та до живого API в M3).
  - `src/pages/HomePage.tsx` — редакційна головна сторінка з темною темою за замовчуванням (`/`).
  - `src/pages/CvPage.tsx` — веб-резюме зі світлою темою за замовчуванням (`/cv`), вкладками Role Lens, хуком злиття `window.__INJECTED_CV_DATA__` та експортом PDF через `window.print()`.
  - `src/pages/WritingListPage.tsx` і `src/pages/WritingPostPage.tsx` — `/writing` і `/writing/:slug` із Markdown + підсвічуванням синтаксису + Mermaid SVG.

### Команди верифікації (Користувач / CI)

```bash
cd /home/ingvar/PhpstormProjects/ingvarsoloma-platform
pnpm install
pnpm run build
# Перевірити згенеровані артефакти
ls -lh dist/cv.json dist/llms.txt
# Перевірити рендеринг PDF на 2 сторінки A4 через headless Chromium / Puppeteer
node -e "import('puppeteer').then(async ({default: p}) => { /* надрукувати http://127.0.0.1:4173/cv і перевірити pageCount <= 2 */ })"
```

### Критерії готовності (Definition of Done)

- `pnpm run build` завершується успішно без жодної помилки TypeScript/Vite.
- Усі маршрути (`/`, `/cv`, `/writing`, `/writing/:slug`, `/cv.json`, `/llms.txt`) коректно рендеряться у світлій і темній темах відповідно до токенів Stitch.
- `/cv` плавно перемикається між лінзами `architect_presales` та `ai_platform_fde` і друкується **рівно на 2 сторінки A4** у примусовій світлій темі.
- Діаграми Mermaid рендеряться як чіткі inline SVG і в `/writing`, і в `BlueprintModal`.

---

## Етап 2 (Milestone 2): Переключення `recruter-agent` на `ingvarsoloma-platform/public/cv.json`

**Мета:** Прибрати крихке нарізання рядків `App.jsx` та LLM-витягування CV у `recruter-agent`, спрямувавши `db.js`, `adaptation.js`, `rpgSkillMap.js` і `resume-pdf.js` безпосередньо на `public/cv.json` і `/cv`.

### Файли для модифікації (у `/home/ingvar/Документи/recruter-agent`)

- `src/config/env.js`:
  - Додати `CV_DATA_FILE` (за замовчуванням: `path.join(CV_PORTFOLIO_PATH, 'public/cv.json')`), `CV_ROUTE_PATH` (за замовчуванням: `/cv`) та `CV_REPO_URL` (замінивши захардкоджений GitHub URL і захардкоджені шляхи `/home/ingvar/Документи/recruter-agent`).
- `src/db.js`:
  - Оновити `getResumeData()` і `getResumeEmbedding()`, щоб вони читали `CV_DATA_FILE` напряму через `JSON.parse()` для `.json` (із м'яким fallback лише якщо налаштовано застарілий `.jsx`). Усуває виклик Gemini при кожній зміні хешу CV.
- `src/services/adaptation.js`:
  - Читати/записувати `public/cv.json` напряму (зберігати `schemaVersion`, `roleLenses`, `blueprints`, `education`, `languages`, адаптуючи `header.title`, `summary`, `skills`, `experience`).
  - Комітити `public/cv.json` у гілку `vacancy/<company>`; архівувати `resume_data.json`, `cover_letter.md`, `analysis.json`, `meta.json` (відмовитися від застарілого знімка `App.jsx`).
- `src/services/rpgSkillMap.js`:
  - Оновити `saveAndCompileRpgSkills()`, щоб скомпільовані `skills`, `methodologies`, `projects` і `achievements` чисто записувалися в `public/cv.json` (із резервною копією з міткою часу в `data/backups/`).
- `src/services/resume-pdf.js`:
  - Встановити `cvUrl` за замовчуванням на `http://127.0.0.1:5173/cv` (із урахуванням `CV_ROUTE_PATH`), зберегти ін'єкцію `window.__INJECTED_CV_DATA__` і видалити застарілий хак `bicyclist-visible` у localStorage.
- `docker-compose.yml` і `.env.example`:
  - Оновити значення `CV_PORTFOLIO_HOST_PATH` за замовчуванням на `/home/ingvar/PhpstormProjects/ingvarsoloma-platform`.
- `test/adaptation.test.js` (новий) + оновити `test/db.test.js`, `test/resume-pdf.test.js`, `test/rpgSkillMap.test.js`.

### Команди верифікації (Користувач / CI)

```bash
cd /home/ingvar/Документи/recruter-agent
npm test
# Димовий тест генерації адаптованого PDF на новому маршруті /cv платформи
node test-pdf.js
```

### Критерії готовності (Definition of Done)

- Усі 13 наявних наборів тестів `node:test` + новий `adaptation.test.js` проходять успішно.
- `getResumeData()` завантажує `ingvarsoloma-platform/public/cv.json` менш ніж за 5 мс без жодного виклику Gemini API.
- `generateTailoredPdf()` ін'єктує `window.__INJECTED_CV_DATA__` у `/cv` і формує валідний 2-сторінковий PDF формату A4 у світлій темі.

---

## Етап 3 (Milestone 3): Публічний Match API (`POST /api/public/match-jd`) + публічний фільтр Qdrant + підключення модального вікна

**Мета:** Підняти ізольований HTTP API-сервер у `recruter-agent`, примусово забезпечити `visibility: "public"` у Qdrant/PostgreSQL, захиститися від prompt injection і зловживань та підключити модальне вікно `Check Role Fit (AI)` на `ingvarsoloma-platform`.

### Файли для створення / модифікації

- **У `/home/ingvar/Документи/recruter-agent`:**
  - `src/db/pgDb.js`: Додати колонку `visibility VARCHAR(20) NOT NULL DEFAULT 'private'` до таблиці `documents` (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`).
  - `src/db/qdrantDb.js`:
    - Додати `visibility = 'private'` до payload у `upsertChunkVector()`.
    - Створити payload-індекс типу `keyword` на полі `visibility` у `initQdrantSchema()`.
    - Додати хелпер `searchPublicChunks(vector, limit, sparseVector)` із захардкодженим фільтром `{ must: [{ key: 'visibility', match: { value: 'public' } }] }`.
  - `src/services/rag/ragEngine.js`: Підтримати параметр `visibility` в `indexDocument()` та `visibilityFilter` у `searchRAG()`.
  - `src/services/publicMatch.js` (новий):
    - Валідація вхідних даних (50–6 000 символів), захист від prompt-injection через XML-розділювачі, збирання контексту лише з публічного RAG + `cv.json`, Gemini Structured JSON Output (схема `PublicMatchJdResponse`) та асинхронне сповіщення про лід у Telegram при `matchScore > 75`.
  - `src/api/middleware/rateLimit.js` і `src/api/middleware/turnstile.js` (нові).
  - `src/api/server.js` (новий): Виділений HTTP-сервер (`API_PORT=3001`), що монтує `POST /api/public/match-jd` і `GET /api/public/health`.
  - `index.js`: Запускати HTTP API-сервер разом із Telegraf-ботом, якщо `ENABLE_API_SERVER !== 'false'`.
  - `scripts/index-public-knowledge.js` (новий): Індексує `ingvarsoloma-platform/public/cv.json` та `src/content/writing/*.md` у Qdrant із `visibility: "public"`.
  - `test/publicMatch.test.js` (новий): Юніт-тести, що перевіряють ліміт у 6 000 символів, відхилення Turnstile, rate-limit `429`, примусовий фільтр `visibility: "public"` і поріг Telegram-сповіщення (`> 75`).
- **У `/home/ingvar/PhpstormProjects/ingvarsoloma-platform`:**
  - `src/components/RoleFitModal.tsx`: Підключити віджет Turnstile + `fetch(VITE_MATCH_API_URL + '/api/public/match-jd')`, стани завантаження/помилок/rate-limit та рендеринг структурованого результату.

### Команди верифікації (Користувач / CI)

```bash
# 1. Запустити юніт-тести в recruter-agent
cd /home/ingvar/Документи/recruter-agent && npm test

# 2. Проіндексувати публічну базу знань
node scripts/index-public-knowledge.js

# 3. Перевірити публічний ендпоінт (dev-режим з обходом Turnstile)
curl -s -X POST http://127.0.0.1:3001/api/public/match-jd \
  -H "Content-Type: application/json" \
  -d '{"jobDescription":"We need a Senior Solutions Architect to design production MCP servers, RAG pipelines on Qdrant/PostgreSQL, and lead technical presales discovery.","turnstileToken":"dev-bypass"}' | jq .

# 4. Перевірити, що перевищення ліміту 6 000 символів повертає 400
python3 -c 'import urllib.request, json; req=urllib.request.Request("http://127.0.0.1:3001/api/public/match-jd", data=json.dumps({"jobDescription":"x"*6001,"turnstileToken":"dev"}).encode(), headers={"Content-Type":"application/json"}); urllib.request.urlopen(req)'
```

### Критерії готовності (Definition of Done)

- Публічний API ніколи не отримує й не розкриває жодного чанка з `visibility: "private"` (підтверджено юніт-тестом, який перевіряє payload фільтра Qdrant).
- Працюють rate limiting (`429`), обмеження у 6 000 символів (`400`) та перевірка Turnstile (`403`).
- `matchScore > 75` запускає неблокуюче сповіщення в Telegram; `<= 75` — не запускає.
- Модальне вікно `Check Role Fit (AI)` в `ingvarsoloma-platform` наскрізно відображає оцінку, вердикт, збіги доказів та чесні прогалини.

---

## Етап 4 (Milestone 4): CLI-воркер `discovery-sync` + внутрішній ендпоінт дельт + Telegram HITL-цикл

**Мета:** Замкнути цикл безперервного оновлення портфоліо: сканувати локальні репозиторії (`neuro42`, `recruter-agent`, `gdg-hackathon`) через Git + MicroIndex, порівнювати дельти з `cv.json` та ринковим попитом і надсилати в Telegram HITL-картки на затвердження.

### Файли для створення / модифікації

- **У `/home/ingvar/Документи/recruter-agent`:**
  - `src/db/pgDb.js`: Додати таблицю `discovery_proposals` (`id`, `run_id`, `repo`, `category`, `title`, `rationale`, `market_demand_count`, `suggested_cv_patch JSONB`, `suggested_public_chunk TEXT`, `status`, `backup_file`, `indexed_doc_id`, `created_at`, `resolved_at`, `rolled_back_at`).
  - `src/services/cvBackup.js` (новий): Керує знімками `data/backups/cv-backup-*.json`, страховими копіями `-pre` перед відкатом, списком версій та безпечним відновленням (`restoreCvBackup`, `rollbackToLatestCvBackup`).
  - `src/services/discoveryDelta.js` (новий):
    - Порівнює вхідну дельту Git + MicroIndex із `cv.json`, Qdrant `document_chunks` і `rpgSkillMap.prioritizeSkills()` + PG `vacancies`.
    - Генерує дедупліковані `PENDING`-пропозиції та надсилає в Telegram HITL-картки (`[Add to CV + Qdrant]` / `[Create Task]` / `[Ignore]`).
    - Реалізує `applyDiscoveryProposal(id)` (зміна `cv.json` + upsert у Qdrant із `visibility: "public"` виключно через HITL) та `rollbackDiscoveryProposal(id)` (відкат `cv.json` і видалення індексованих чанків у Qdrant).
  - `src/api/routes/internalDiscovery.js` (новий): Обробник `POST /api/internal/discovery-delta` із прив'язкою до loopback та автентифікацією Bearer `INTERNAL_API_TOKEN`.
  - `src/bot/index.js` і `src/bot/handlers.js`: Зареєструвати inline callback-обробники `disc_apply_*`, `disc_rollback_*`, `disc_task_*`, `disc_ignore_*`, а також `/rollback` (`/rollback_cv`), кнопку `↩️ Відкат CV`, `cv_rb_latest` та `cv_rb_*`.
  - `src/cli/discovery-sync.js` (новий) + скрипт `"discovery:sync"` у `package.json`:
    - Читає налаштовані `DISCOVERY_TARGETS`, витягує `git log <cursor>..HEAD`, запитує MicroIndex MCP (`search_code` / `get_code_chunk`) для змінених файлів, примусово застосовує жорсткий Privacy Deny-List (`COGNITIVE_PROFILE.md`, `*roadmap*`, `*.env*`, `*secret*`, `*adminsdk*`, `data/archive/*`), надсилає дельту POST-запитом і зсуває курсор лише при HTTP `200`.
  - `test/discoveryDelta.test.js` (новий): Юніт-тести для фільтрації за privacy deny-list, відхилення Bearer-автентифікації (`401`), збереження пропозицій, переходів станів HITL apply/ignore/rollback та безпечного відновлення `cvBackup.js`.

### Команди верифікації (Користувач / CI)

```bash
cd /home/ingvar/Документи/recruter-agent
npm test

# Пробний запуск discovery-sync (друкує очищений JSON дельти без POST і без зсуву курсора)
node src/cli/discovery-sync.js --dry-run

# Живий локальний запуск на loopback API
node src/cli/discovery-sync.js
```

### Критерії готовності (Definition of Done)

- `--dry-run` підтверджує, що жоден приватний файл (`COGNITIVE_PROFILE.md`, `.env`, `secrets/`, `roadmap.md`, `firebase-adminsdk`) не потрапляє у вихідні payload-и.
- `POST /api/internal/discovery-delta` відхиляє відсутній/невалідний Bearer-токен зі статусом `401` і створює `PENDING`-пропозиції в PostgreSQL.
- Telegram-бот доставляє HITL-картки пропозицій; натискання `[Add to CV + Qdrant]` оновлює `public/cv.json` та індексує чанк із `visibility: "public"`, кнопка `[↩️ Відкотити зміни]` та `/rollback` забезпечують швидкий відкат до попередньої версії CV + Qdrant, а `[Ignore]` запобігає повторному пропонуванню.
- Усі набори тестів `node:test` у `recruter-agent` залишаються зеленими.
