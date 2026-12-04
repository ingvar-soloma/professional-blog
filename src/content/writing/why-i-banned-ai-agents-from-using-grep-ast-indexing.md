---
title: "Why I Banned AI Agents from Using Grep: AST Indexing, Governance Rules, and 90%+ Token Savings"
date: "2026-12-02"
updated: "2026-12-04"
readTime: "9 min read"
summary: "Many teams still maintain bloated .md documentation files and let AI agents read entire source files via grep. Here is how local AST indexing (Tree-sitter + LanceDB + MCP), strict AGENT_RULES, and pytest quality gates cut context token consumption by 90.4% even against optimized ripgrep (and 98.8% vs. full-file reads) — plus the open-source microindex-mcp starter repo."
tags:
  - AST
  - MicroIndex
  - MCP
  - RAG
  - AI
  - Performance
ogImage: "/og/ast-indexing-np42-card.png"
aliases:
  - ast-indexing-microindex
linkedinPosts:
  - "Why I banned my AI agents from using Grep | https://lnkd.in/p/dz5xkE6E | 215+ reactions · 86 comments · 9 reposts · 55.3k+ impressions"
  - "Indexer + Skills: How to actually force an AI agent to use your MCP (with rg + ±30L benchmarks) | https://lnkd.in/p/d8j6EC3x | Follow-up: rg ±30L benchmarks & microindex-mcp"
visibility: public
---

Most engineering teams today feed codebase context to AI agents in one of two ways: either they maintain massive `.md` files (`architecture.md`, `docs/*.md`, sprawling `CLAUDE.md` files), or they let agents run `grep` / `ripgrep` and read matched files from top to bottom.

Both approaches break down on a real codebase. Markdown descriptions of code are a prose translation of your system that starts drifting from reality within two sprints. Meanwhile, the classic `grep + read_file` loop burns through context windows: to inspect a single 25-line method, the model pulls in a 500-line file packed with imports, sibling methods, and boilerplate. That doesn't just drain token budgets and rate limits — it floods LLM attention with noise.

In my multi-stack production platform `np42.dev` (`neuro42` — `PHP/Laravel` + `Vue 3` + `Python/FastAPI`, 329 files / 3,811 AST chunks), I solved this with two layers:

1. **Local AST Indexing (`microindex-mcp`)** built on Tree-sitter, SentenceTransformers, and LanceDB — replacing blind file reads.
2. **Agentic Governance (`AGENT_RULES.md` + Skills)** — strict repository-level policies that force the agent to query the index instead of falling back to `grep` out of habit.

**Open-Source Starter Repo (`v1.0-lite`):** I extracted this exact setup into a standalone, zero-cloud repository (~580 lines of Python, 2 MCP tools, `AGENT_RULES.md` templates, and a 1-command `make bench-repo` script): [github.com/ingvar-soloma/microindex-mcp](https://github.com/ingvar-soloma/microindex-mcp).

*(Terminology note: in casual conversation, people often refer to this as "ATS indexing," though the proper term is **AST** — Abstract Syntax Tree.)*

---

## Why `grep + read_file` (and Even Disciplined `rg ±30L`) Loses on Context Noise

A typical context discovery loop in an AI-IDE looks like this:

1. The agent runs a keyword search across the repository.
2. It gets back 3–5 matching files.
3. It calls `read_file` on each file in full — or, in disciplined CLI agents, reads a `±30`-line window around every match.

In practice, even disciplined `rg + ±30L` still pulls in 3,000–7,300+ tokens of surrounding boilerplate per query, while full-file reads routinely exceed 30,000–60,000 tokens. Naive code RAG (slicing files every 1,000 characters) isn't much better — it cuts functions and classes right down the middle of syntactic structures.

## Real Benchmark Numbers Across Scales (Including `rg + Targeted ±30L`)

Instead of relying on gut feelings, the `microindex-mcp` benchmark suite (`make bench-repo` using `tiktoken/o200k_base`, `top_k=5`) measures **MicroIndex (AST + Vector)** against two baselines:

- **Naive `Grep + Full-File` Read**
- **Disciplined `rg + Targeted (±30L)`** (60-line window around every `ripgrep` hit)

### 1. Large Production Codebase (`np42.dev` / `neuro42` — 329 files, 3,811 AST chunks)

| Metric | MicroIndex (AST + Vec) | rg + Targeted (±30L) | Grep + Full-File |
| --- | --- | --- | --- |
| `Avg Tokens / Query` | `705.6` | `7,332.3` (**-90.4%**) | `60,666.7` (**-98.8%**) |
| `Hit@5` | `0.80` | `1.00` | `1.00` |
| `MRR` | `0.80` | `—` | `—` |
| `Latency Avg (ms)` | `15.9 ms` | `—` | `—` |

![MicroIndex Benchmark Report Card for np42.dev (v1.0-lite)](/writing/ast-indexing-microindex/np42-v1.0-lite-benchmark-card.svg)

### 2. Across 5 Repositories (From 4-File Demo to 329-File Platform)

| Repository | Files / Chunks | Hit@5 (AST / rg) | Avg Tokens (AST vs. rg ±30L vs. Full) | Savings vs. rg ±30L | Savings vs. Full-File |
| --- | --- | --- | --- | --- | --- |
| `np42.dev` (PHP+Vue+Py) | `329 / 3,811` | `0.80 / 1.00` | `705.6` vs. `7,332.3` / `60,666.7` | **-90.38%** | **-98.84%** |
| `recruter-agent` (Python) | `70 / 1,185` | `0.90 / 0.90` | `758.8` vs. `5,610.2` / `41,980.0` | **-86.47%** | **-98.19%** |
| `chatgog-v2` (Event-Driven) | `92 / 410` | `0.80 / 0.70` | `539.5` vs. `3,253.3` / `10,795.9` | **-83.42%** | **-95.00%** |
| `microindex-mcp` (Python) | `19 / 274` | `1.00 / 1.00` | `884.8` vs. `3,751.4` / `11,399.5` | **-76.42%** | **-92.24%** |
| `polyglot-mini` (Fixture) | `4 / 44` | `1.00 / 1.00` | `691.7` vs. `1,913.3` / `1,691.2` | **-63.85%** | **-59.10%** |

![MicroIndex Benchmark Report Card for polyglot-mini fixture (v1.0-lite)](/writing/ast-indexing-microindex/polyglot-mini-v1.0-lite-benchmark-card.svg)

System profile: cold model startup takes `~624 ms`, warm query latency is `10.8–32.2 ms`, and the local `.lancedb_data` index occupies under `30 MB` on disk while running 100% offline (`HF_HUB_OFFLINE=1`) with zero external API calls.

### The Honest Trade-Off

- **Where pure dense `v1.0-lite` still compromises:** On the 329-file `np42.dev` codebase, exact lexical `rg` achieves `1.00` `Hit@5` vs. `0.80` for pure `all-MiniLM-L6-v2` embeddings when a query relies on exact `camelCase` identifiers or event strings. That is why the upcoming `v2.0-hybrid` tag adds deterministic AST scope headers (`Class::method`) + LanceDB built-in BM25 hybrid search.
- **Where AST wins decisively:** Even against disciplined `rg + ±30L`, AST retrieval cuts context spend by **76–90%** across every real project while delivering complete, unbroken syntactic methods (`start_line..end_line`) instead of arbitrary line slices.

---

## How MicroIndex Works Under the Hood

The entire pipeline lives in two compact modules: `indexer.py` (index construction and incremental updates) and `mcp_server.py` (a `FastMCP` wrapper exposing tools to AI agents).

```mermaid
flowchart LR
    IDE["AI-IDE / Agent"] -->|MCP stdio| Server["mcp_server.py (FastMCP)"]
    Server -->|"AST Chunking (max 1500 chars)"| TS["Tree-sitter (php, vue, py, ts, js)"]
    TS -->|"Embeddings (384d)"| ST["SentenceTransformer all-MiniLM-L6-v2"]
    ST -->|Local Vector Store| LDB["LanceDB (.lancedb_data)"]
```

Indexing and retrieval run through 6 steps:

### 1. Project Filtering (Cutting Out Noise)

`update_index(project_dir)` traverses the repository tree while skipping generated and vendor directories (`.git`, `node_modules`, `vendor`, `storage`, `dist`, `build`, `venv`, `.lancedb_data`, hidden folders), indexing only target source extensions: `.py`, `.ts`, `.tsx`, `.js`, `.jsx`, `.php`, `.vue`.

### 2. Parsing into an Abstract Syntax Tree (Tree-sitter)

Instead of regex heuristics, each language is parsed with its native `tree-sitter` grammar:

- `.php` → `tree-sitter-php`
- `.py` → `tree-sitter-python`
- `.ts` → `tree-sitter-typescript`; `.tsx`, `.jsx`, `.js` → `tsx` grammar
- `.vue` → two-stage parsing inside `chunk_vue_node`: first, `tree-sitter-html` separates `<template>` from `<script>`. If `<script>` exceeds `1,500` characters, its body is parsed separately with the TypeScript grammar while preserving exact `line_offset` values and tagging nodes as `vue_script:<node_type>`.

### 3. Recursive AST Chunking (`chunk_node`, `1,500`-char budget)

The chunker respects syntactic boundaries:

- If an AST node fits within `max_chars = 1500` (~350–400 tokens), it is stored intact with exact `start_line`, `end_line`, and `node_type` metadata.
- If a node is too large (such as a 400-line controller or service class), the function **never splits mid-line**: it recursively descends into child nodes, merges small adjacent siblings within the `1,500`-character budget, and further subdivides oversized children.

### 4. Incremental Updates via SHA-256 (`index_state.json`)

Each chunk receives an ID (`chunk_id = "<rel_path>_<i>"`) and a SHA-256 hash computed over `"<rel_path>:<content>"`:

- Matching hash in `index_state.json` → skipped with zero re-embedding.
- New or modified chunks → embedded and upserted.
- Removed chunks (`deleted_ids`) → pruned from the vector table.

### 5. Architectural Context Prefix + Local Vector Storage in LanceDB

Before embedding, each chunk is prefixed with its relative file path:

```text
File: <rel_path>
<chunk code>
```

This simple prefix lets the embedding capture both function logic and architectural placement (`Services/`, `Jobs/`, `Components/`). A local `SentenceTransformer("all-MiniLM-L6-v2")` model generates a `384`-dimensional vector and stores it in the `code_chunks` table inside **LanceDB** (`CodeChunk` schema: `id`, `file_path`, `content`, `node_type`, `start_line`, `end_line`, `vector`).

### 6. Precision Retrieval via MCP (Minimal 2-Tool Surface)

Exposing 15+ graph/Cypher/trace tools pads every turn's system prompt and increases routing errors. `mcp_server.py` exposes just two focused retrieval tools (alongside index sync):

- `search_code(query, top_k=5)` — semantic search over AST chunks in LanceDB.
- `get_code_chunk(file_path, node_type="")` — direct retrieval of specific AST nodes from a known file without loading the entire file.

---

## The Biggest Trap: Forcing the Agent to Actually Use the Index

Spinning up an MCP server is only half the work. In practice, most models (across both IDEs and CLI agents) default to familiar `grep` and `read_file` calls out of habit, ignoring newly registered MCP tools.

To make the indexer stick, you need a combination of **concise repository rules (`AGENT_RULES.md`) + repeatable workflow skills**.

### 1. Rules in `AGENT_RULES.md` (Instead of Bloated `.md` Docs)

Markdown files are best reserved for **rules of engagement**, not prose mirrors of your classes. A compact 10–15 line policy block in the repository root dramatically changes agent behavior:

```markdown
## Code Discovery & Token Discipline (Mandatory)
- NEVER run broad `grep` or full-file `read_file` for initial codebase exploration.
- ALWAYS start with MicroIndex MCP: call `search_code(query, top_k=5)` to locate relevant AST chunks.
- To inspect specific methods or classes in a known file, use `get_code_chunk(file_path, node_type)` instead of reading the entire file.
- Use exact text search (`grep`) ONLY when searching for an exact symbol rename, config key, or literal string after AST discovery.
- Before editing an unfamiliar module, read only the exact line range returned by MicroIndex.
```

### 2. A Skill / Runbook for Repeatable Workflows

For recurring tasks (sprint change audits, refactoring plans, feature scoping), codify the exact tool sequence inside a `SKILL.md`:

1. Trigger an incremental index update (`make index` or `update_index` — only changed chunks are re-embedded via SHA-256).
2. Run semantic AST search via `search_code` across the task domain.
3. Pull exact method contracts via `get_code_chunk`.
4. Only then write the implementation plan or edit code.

---

## Try It on Your Own Repo in 60 Seconds (`microindex-mcp`)

You can benchmark local AST indexing against both `Grep + Full-File` and `rg + Targeted (±30L)` on any local repository:

```bash
git clone https://github.com/ingvar-soloma/microindex-mcp.git
cd microindex-mcp
make setup

# Run the 3-way benchmark on your own codebase
make bench-repo TARGET=/path/to/your-repo
```

![MicroIndex CLI benchmark output on recruter-agent showing per-query breakdown](/writing/ast-indexing-microindex/recruter-agent-cli-benchmark.jpg)

And to prevent silent RAG degradation as your codebase grows, `make test` runs automated `pytest` quality gates enforcing hard thresholds on multi-language coverage (`.php`, `.vue`, `.py`, `.ts`), `Hit@5`, `MRR`, token savings, and warm query latency.

---

## Conclusion

Markdown files work great as a concise contract of rules and constraints (`AGENT_RULES.md`), but poorly as a map of living code. Moving AI agents away from prose documentation and blind `grep + read_file` loops onto a local AST index backed by strict governance rules and automated tests solves three problems at once: agents always see the true state of the codebase, search runs in `~16 ms`, and context token waste drops by 90%+ even compared to disciplined `ripgrep`.
