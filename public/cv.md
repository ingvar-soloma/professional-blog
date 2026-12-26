# Ihor Solomianyi

**Solutions Architect | Technical Consulting & AI Integration**
Bulgaria (Remote / B2B) · Available for B2B & Advisory · EET

- Email: ingvar.soloma@gmail.com
- Web: https://ingvarsoloma.dev/cv
- LinkedIn: https://linkedin.com/in/ingvar-soloma
- GitHub: https://github.com/ingvar-soloma
- Canonical JSON: https://ingvarsoloma.dev/cv.json

---

## Summary

Solutions Architect and Senior AI Engineer with 6+ years of commercial experience in backend systems, technical discovery, and enterprise architecture. Proven track record leading scoping sessions with CTOs and stakeholders, translating business constraints into defensible architectures, effort estimates, and migration plans.

Pragmatic AI architect specializing in production LLM pipelines, Model Context Protocol (MCP) integrations, and deterministic evaluation—delivering measurable ROI while mitigating hallucination, latency, and security risks across Python/FastAPI, Go, PHP/Laravel, PostgreSQL, Qdrant, and Docker.

## Skills

- **Architecture & Consulting:** Technical Presales, Discovery & Scoping Sessions, Technical Proposals & Estimation, System Design & Trade-off Analysis, Migration Planning, C-level / Stakeholder Communication
- **AI Systems, RAG & Evaluation:** AI Feasibility & Risk Assessment, MCP / FastMCP Tool Calling, Structured Outputs & Guardrails, RAG & Hybrid Search (Qdrant), Agentic Orchestration (@google/adk, Antigravity), LLM-as-a-Judge, Ragas & OpenTelemetry
- **Backend & Data Infrastructure:** Python (FastAPI), Go, PHP 8+ (Laravel), PostgreSQL, RabbitMQ, REST / gRPC / OAuth, Docker

## Experience

### Senior Software Architect / Independent Contractor — Ingvarsoloma.dev (Contract)
*Mar 2026 – Present · Remote*

- **Hybrid AI Architecture & Trade-off Governance (NP42)::** Architected np42.dev decoupling a deterministic Laravel 13 core from an asynchronous Python 3.12 / FastAPI AI & psychometric engine (NumPy/SciPy GRM IRT + CAT); documented trade-offs via ADRs (deliberately choosing relational PostgreSQL 17 Closed-Loop Calibration over premature vector/RAG infrastructure).
- **LLM FinOps, Resilience & End-to-End Observability::** Engineered Redis-backed Circuit Breaker, daily USD spend caps, and rate limits for Gemini API; implemented W3C traceparent / OpenTelemetry tracing across Laravel, Horizon queues, and FastAPI exported to Arize Phoenix behind an authenticated admin reverse-proxy.
- **Event-Driven Pipelines & ACID Credit Ledger::** Migrated blocking LLM calls to non-blocking 202 Accepted Horizon queues with exponential backoff, persistent failure state, and Reverb WebSocket updates; built an idempotent, lockForUpdate-protected credit ledger with automatic failure refunds.
- **Offline ML/LLM Evaluation & Telemetry::** Built an 8-rubric LLM-as-a-Judge quality-vs-cost benchmark (20 cases, hallucination traps, 100% schema/hallucination pass) and immutable prediction telemetry computing Brier Score, MAE, Precision@5, and ROC-AUC.
- **CI/CD & AI Developer Tooling::** Built a path-filtered GitHub Actions pipeline (Larastan, Pest, Ruff, linux/arm64 Docker Buildx -> GHCR, atomic asset swap) and an offline Tree-sitter + LanceDB MCP code indexer reducing agent context tokens by ~96% (Hit@5 = 1.00).
- **B2B Consulting, Recruter Agent & Community::** Designing scalable LLM pipelines and Laravel/Python architectures for B2B clients; built Recruter Agent (@google/adk, Qdrant), won 2nd place at GDG AI Hackathon, and spoke at Nx Meetup.

### Senior Backend & AI Solution Architect — Ingvarsoloma.dev
*Aug 2025 – Dec 2025 · Remote · Iceland*

- **LLM Pipeline & Content Intelligence::** Designed an automated multi-step LLM pipeline for high-scale data analysis, distributed processing, and relevancy scoring models.
- **Backend Decoupling & AI Mentorship::** Decoupled API service boundaries for predictable LLM tool integration and led internal Prompt Engineering workshops.

### Independent Contractor / Solutions Architect — Confidential (EdTech & Logistics)
*Apr 2024 – Aug 2025 · Remote*

- **EdTech Adaptive Learning Backend::** Engineered a scalable Spaced Repetition System (SRS) backend in Laravel with real-time difficulty adjustment and automated delivery.
- **Event Telemetry & OAuth Unification::** Built resilient data ingestion pipelines (99.9% uptime, Telegram/Slack alerts) and unified OAuth connectors (-30% integration time). (99.9%)

### Senior Full-Stack Engineer / Architectural Consultant — Newgen Ukraine
*Feb 2023 – Mar 2024 · Remote*

- **FinTech Binance API & US Tax Compliance::** Engineered secure Binance API integrations to automate complex trading history processing and US tax compliance reporting.
- **Engineering Standards & Consulting::** Decreased new bug reports by 75% via TDD and SOLID code reviews, and designed modular REST API architectures for high-load CRMs. (75%)

### Full-Stack Developer (Lead on HR-Tech module) — Aniart
*Nov 2021 – Dec 2022 · Kyiv, Ukraine · Hybrid*

- **360° HR Evaluation Automation::** Architected and owned a 360-degree performance evaluation module integrated into the core corporate CRM, replacing Excel workflows.
- **Legacy Migration to Laravel 8::** Led the migration of legacy PHP systems to Laravel 8, establishing maintainable architecture and predictable sprint planning.

### Software Engineer (Communication & InfoSec Focus) — TCM Group Ukraine
*Feb 2019 – Oct 2021 · Kyiv, Ukraine*

- **Communication Matrix & VoIP Integration::** Built custom Email/SMS/Voice engine (<1 week rollout vs 1 month) and one-click CRM-to-VoIP anomaly ticketing.
- **InfoSec & Auditing::** Championed internal security protocols in a regulated legal environment, running social engineering audits and injection mitigations.

## Selected Projects & Architecture Blueprints

### SEOProfy MCP Chat
*MCP · PORTAL · GEN-UI*

Production LLM chat via MCP interacting with the SEO portal to query/manage account data and render structured UI components.

**Stack:** MCP, Structured UI, LLM Pipeline, PHP/Python
**Case Study / Link:** https://ingvarsoloma.dev/work/seoprofy-mcp

### Recruter Agent
*@GOOGLE/ADK · QDRANT*

Multi-agent candidate evaluation system combining Qdrant Hybrid Search, PostgreSQL, RabbitMQ/Docker, and LLM-as-a-Judge scoring.

**Stack:** @google/adk, Qdrant Hybrid Search, LLM-as-a-Judge, PostgreSQL, OpenTelemetry
**Case Study / Link:** https://ingvarsoloma.dev/work/recruter-agent

### np42.dev Platform
*LARAVEL 13 · FASTAPI · OTEL*

Decoupled AI neuro-profiling platform isolating ACID billing, Horizon/Reverb async pipelines, and Closed-Loop Calibration in Laravel 13 / PostgreSQL 17 from Python 3.12 / FastAPI LLM inference and NumPy/SciPy IRT + CAT.

**Stack:** Laravel 13, FastAPI, PostgreSQL 17, Arize Phoenix, LLM Evals
**Case Study / Link:** https://ingvarsoloma.dev/work/np42

### GDG AI Hackathon — Eval Engine & MCP
*ANTIGRAVITY · MCP · EVALS*

2nd-place agentic workflow on Google Antigravity and MCP with a deterministic evaluation engine (evaluation.engine.ts).

**Stack:** Google Antigravity, MCP, evaluation.engine.ts, Gemini, Claude
**Case Study / Link:** https://ingvarsoloma.dev/work/gdg-eval

### MicroIndex MCP (Open Source)
*TREE-SITTER · LANCEDB · FASTMCP*

Zero-cloud local AST code indexer & 2-tool FastMCP server (~580 LOC Python) replacing blind grep/ripgrep loops, cutting agent context tokens by 90.4% vs. rg (±30L) and 98.8% vs. full-file reads across 329-file polyglot repos.

**Stack:** Python, Tree-sitter, LanceDB, FastMCP, AST, RAG
**Case Study / Link:** https://ingvarsoloma.dev/work/microindex-mcp

## Methodologies & Practices

Technical Presales & Discovery · Systemic Architecture · AI Feasibility & Risk Governance · SOLID / TDD / Clean Architecture · Domain-Driven Design (DDD) · C-level Communication · Public Tech Talk (Nx Meetup)

## Education

**B.Sc. in Software Engineering** — National Aviation University (NAU) (2018 - 2023 • Kyiv, Ukraine)
Focus on software architecture and engineering principles.

## Languages

- **English:** Upper-Intermediate / Fluent in Technical & Client Communication — Int'l Teams, Nx Meetup Tech Talk
- **Ukrainian:** Native
