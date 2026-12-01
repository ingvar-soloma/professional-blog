---
title: "Why I Banned AI Agents from Using Grep: AST Indexing, Governance Rules, and 97% Token Savings"
date: "2026-12-02"
readTime: "8 min read"
summary: "Many teams still maintain bloated .md documentation files and let AI agents read entire source files via grep. Here is how local AST indexing (Tree-sitter + LanceDB + MCP), strict AGENT_RULES, and pytest quality gates cut context token consumption by 97.3% in neuro42."
tags:
  - AST
  - MicroIndex
  - MCP
  - RAG
  - AI
  - Performance
visibility: public
---

Most engineering teams today feed codebase context to AI agents in one of two ways: either they maintain massive `.md` files (`architecture.md`, `docs/*.md`, sprawling `CLAUDE.md` files), or they let agents run `grep` and read matched files from top to bottom.

Both approaches break down on a real codebase. Markdown descriptions of code are a prose translation of your system that starts drifting from reality within two sprints. Meanwhile, the classic `grep + read_file` loop burns through context windows: to inspect a single 25-line method, the model pulls in a 500-line file packed with imports, sibling methods, and boilerplate. That doesn't just drain token budgets and rate limits — it floods LLM attention with noise.

In my multi-stack project `neuro42` (`PHP/Laravel` + `Vue 3` + `Python/FastAPI`), I solved this with two layers:

1. **Local AST Indexing (MicroIndex MCP)** built on Tree-sitter, SentenceTransformers, and LanceDB — replacing blind full-file reads.
2. **Agentic Governance (`AGENT_RULES.md` + Skills)** — strict repository-level policies that force the agent to query the index instead of falling back to `grep` out of habit.

*(Terminology note: in casual conversation, people often refer to this as "ATS indexing," though the proper term is **AST** — Abstract Syntax Tree.)*

---

## Why `grep + read_file` Loses Before Generation Even Starts

A typical context discovery loop in an AI-IDE looks like this:

1. The agent runs a keyword search across the repository.
2. It gets back 3–5 matching files.
3. It calls `read_file` on each file in full (or in large line ranges).

In practice, this causes an immediate spike in input tokens. When an agent looks up an async queue job or a specific Vue component, it ingests tens of thousands of tokens of unrelated code. Naive code RAG (slicing files every 1,000 characters) isn't much better — it cuts functions and classes right down the middle of syntactic structures.

## Real Benchmark Numbers on `neuro42`

Instead of relying on gut feelings, an automated benchmark (`make index-bench` using `tiktoken/o200k_base`, `top_k=5`, across 10 queries spanning `semantic`, `symbol`, and `cross_stack` categories) compares **MicroIndex (AST + Vector)** against a **Baseline (`grep` + full-file read)**:

| Metric | MicroIndex (AST + Vec) | Baseline (Grep + File) | Delta |
| --- | --- | --- | --- |
| `Hit@5` | `0.900` | `0.900` | Parity |
| `MRR` (Mean Reciprocal Rank) | `0.625` | `0.783` | -20% (trade-off) |
| `Avg Chunk Precision` | `0.580` | `0.300` | **+93%** |
| `Latency Avg (ms)` | `32.26` | `250.94` | **7.78x faster** |
| `Latency P50 (ms)` | `31.37` | `275.00` | **8.77x faster** |
| `Latency P95 (ms)` | `35.32` | `300.79` | **8.52x faster** |
| `Avg Tokens / Query` | `872.0` | `31,751.0` | **-97.3% tokens** |
| `Total Tokens (10 queries)` | `8,720` | `317,510` | **-308,790 tokens** |

System profile: cold model startup takes `624.0 ms`, peak Python memory allocation is `224.32 MB`, and `Max RSS` is `1206.24 MB`. The entire local `.lancedb_data` index occupies **`27.94 MB`** on disk and runs 100% offline (`HF_HUB_OFFLINE=1`) with zero external API calls.

### Notable Query Examples & The Honest Trade-Off

- **`q04_queue_vectors` (locating `ProcessAiVectorsJob`):** `170` tokens vs. `16,831` in baseline (**99.0% reduction**), `31.7 ms` vs. `160.7 ms`.
- **`q06_vue_factor_controls` (Vue 3 interactive components):** `1,110` tokens vs. `56,372` (**98.0% reduction**), achieving `Hit/RR = Y/1.00` vs. `Y/0.50` for grep.
- **`q05_movie_matcher`:** `1,128` tokens vs. `53,203` (**97.9% reduction**).
- **Where `grep` still wins (`MRR` trade-off):** At identical `Hit@5 = 0.900`, classic keyword `grep` achieves a higher `MRR` (`0.783` vs. `0.625`) when a query contains an exact class or symbol identifier (such as `EnsureUserIsAdmin`). However, with nearly double the `Avg Chunk Precision` (`0.580` vs. `0.300`) and total context dropping from `317,510` to `8,720` tokens, the agent gets a far cleaner signal with minimal noise.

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

### 6. Precision Retrieval via MCP

For querying, the agent uses two focused retrieval tools in `mcp_server.py` (alongside `update_index`):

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

This eliminates aimless wandering across 15 files and ensures the agent operates on clean syntactic units from step one.

---

## Verification & `pytest` Quality Gates

Any retrieval optimization without automated checks eventually degrades. In `neuro42`, indexing quality is enforced by `pytest` gates (**8/8 tests passing in 31.73s**):

- `scripts/benchmark_code_indexing.py` — compares **MicroIndex (AST + Vector)** against **Baseline (`grep` + full-file read)** across 10 benchmark queries.
- `scripts/test_code_indexing.py` — enforces hard thresholds:
  - **Multi-stack coverage (`test_index_covers_php_vue_and_python_files`):** verifies >100 indexed chunks in `index_state.json` spanning `.php`, `.vue`, and `.py`.
  - **Retrieval relevance (`test_microindex_relevance_hit_rate_and_mrr`):** `Hit@5 >= 0.70` (actual: `0.900`) and `MRR >= 0.50` (actual: `0.625`).
  - **Token savings (`test_microindex_saves_llm_context_tokens_vs_full_file_baseline`):** threshold `>= 30.0%` (actual: `97.3%`).
  - **Query latency (`test_microindex_warm_query_latency_within_budget`):** `avg < 250 ms` (actual: `32.26 ms`), `p95 < 500 ms` (actual: `35.32 ms`).
  - **Disk footprint (`test_index_disk_footprint_is_compact`):** `0.1–200.0 MB` (actual: `27.94 MB`).
  - **Cross-language AST retrieval (`test_ast_chunk_retrieval_across_all_languages`):** verifies non-empty AST chunks with valid line ranges for `AssessmentService.php`, `CustomMediaSection.vue`, and `ai-engine/main.py`.

Running everything locally in `neuro42` takes three commands:

```bash
# 1. Incrementally update the local AST index
make index

# 2. Run the comparative benchmark (MicroIndex vs Baseline)
make index-bench

# 3. Execute all pytest quality gates
make index-test
```

---

## Conclusion

Markdown files work great as a concise contract of rules and constraints (`AGENT_RULES.md`), but poorly as a map of living code. Moving AI agents away from prose documentation and blind `grep + read_file` loops onto a local AST index backed by strict governance rules and automated tests solves three problems at once: agents always see the true state of the codebase, search becomes ~8x faster, and context token waste drops by 97%.
