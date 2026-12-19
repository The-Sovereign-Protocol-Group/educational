<div align="center">

<img src="./assets/banner.svg" alt="Coding Academy" width="100%"/>

<br/>

**An interactive coding academy that teaches by running real code in your browser:**
lessons → hands-on challenges → hidden-test grading → skill assessment.

<br/>

![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4.1-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-f38020?style=for-the-badge&logo=cloudflare&logoColor=white)

[**Overview**](#-overview) ·
[**Editions**](#-two-editions) ·
[**Features**](#-features) ·
[**Quick Start**](#-quick-start) ·
[**Architecture**](#-architecture) ·
[**Scoring**](#-scoring) ·
[**API**](#-api) ·
[**Deploy**](#-deploy-to-cloudflare)

</div>

---

## ✨ Overview

This repository contains **two editions** of the same idea: a learning platform where every concept is paired with code you can run immediately, and every challenge is graded by visible **and** hidden tests, so you learn edge cases, not just the happy path.

- 🧪 **Real execution**: code runs in a sandboxed Web Worker with a hard timeout, never on a server you don't control.
- 🪜 **Three tiers**: *Basic* (zero experience) → *Intermediate* (project ready) → *Advanced* (university CS & systems).
- 🎯 **Honest grading**: correctness, edge cases and speed are scored separately.
- 📴 **Offline-first**: progress lives on your device. Syncing is optional and anonymous (no accounts, no emails).

---

## 🧭 Two Editions

| | 🔷 **Lattice Academy** *(flagship)* | 🔶 **Kiln Academy** *(interactive dev)* |
|---|---|---|
| **Folder** | `flagship-coding-academy-architecture` | `interactive-coding-academy-development` |
| **Front end** | React 19 + Vite 7 SPA | Next.js 16 (App Router) |
| **Styling** | Tailwind 4 · Plus Jakarta Sans · JetBrains Mono | Tailwind 4 · Figtree · JetBrains Mono |
| **Languages taught** | JavaScript · TypeScript · Python · Rust | JavaScript · TypeScript |
| **Curriculum** | 12 modules (4 languages × 3 tiers) · 9 challenges | 11 core modules, each with a lesson and a challenge · 6 assessment items |
| **Execution** | Per-language Web Workers (V8, `tsc`, Pyodide/WASM, remote `rustc`) | Web Worker + Sucrase TS transpile |
| **Backend** | Cloudflare Worker + **D1** (optional) | Next.js route handlers + **PostgreSQL / Drizzle**, or Cloudflare Worker + **D1** |
| **Identity** | Anonymous sync code `LT-XXXXXX` | Anonymous device UUID (`x-client-id`) |
| **Extras** | Skill map, library & slide exporters, shareable solutions, settings | Timed assessment, hint drawer, live snippets, sync status |
| **Build output** | Single self-contained HTML file | Standard Next.js build |

---

## 🚀 Features

<table>
<tr>
<td width="50%" valign="top">

### 📚 Learn
- Concept lessons with **mental models**, pitfalls and quizzes
- Inline **live snippets** you can edit and run
- Prerequisite-aware module ordering
- Skill map showing progress per language and tier

</td>
<td width="50%" valign="top">

### 🏋️ Practice
- Split-pane **editor + results** workspace
- Visible tests *and* hidden edge-case tests
- **Three-step hints** (nudge → clue → plan)
- Per-test timing, console output and readable stack traces

</td>
</tr>
<tr>
<td valign="top">

### 📝 Assess
- Timed skill test with a topic-by-topic breakdown
- Placement level: Basic / Intermediate / Advanced
- **Recommends the next module** from your weakest topic

</td>
<td valign="top">

### 📦 Share &amp; Export *(Lattice)*
- HTML slide decks with speaker notes and print-to-PDF
- Marp / Slidev compatible Markdown
- Cheat-sheet style reference pages (algorithms, data structures)
- Test-suite bundles you can run locally
- Public, shareable solution links

</td>
</tr>
</table>

---

## 🧩 Curriculum

### Lattice Academy

| Tier | Focus | Lab challenges |
|---|---|---|
| 🟢 **Basic** | Values, decisions, loops, functions, arrays, objects, reading errors | `fizz-buzz` · `sum-even-squares` · `is-palindrome` |
| 🟡 **Intermediate** | Closures, functional pipelines, async, error handling, recursion, data structures | `balanced-brackets` · `two-sum` · `parse-and-sum` |
| 🔴 **Advanced** | Memoization, graph search, complexity and systems thinking | `fib-memo` · `shortest-path` · `count-islands` |

Each of the 4 languages (JS, TS, Python, Rust) gets all three tiers → **12 modules**:
`js-basic` … `rs-advanced`.

### Kiln Academy

| Tier | Modules |
|---|---|
| 🟢 **Basic** | Values, Types & Decisions · Loops & Functions · Arrays & Objects |
| 🟡 **Intermediate** | Closures & State Patterns · Array Pipelines · Promises, async/await & Errors · Recursion & Data Structures |
| 🔴 **Advanced** | Complexity & Profiling · Graph & Tree Traversal · Dynamic Programming & Memoization · Event Emitters & Concurrency |

Each module pairs a lesson with a challenge (e.g. *FizzBuzz, the honest version*, *Build a mini state store*, *Coin change*, *Event emitter*).

---

## ⚡ Quick Start

> Requires **Node.js 20+** and npm.

<details open>
<summary><b>🔷 Lattice Academy (Vite)</b></summary>

```bash
cd flagship-coding-academy-architecture
npm install
npm run dev        # http://localhost:5173
npm run build      # → dist/index.html (single file)
npm run preview
```

The app works **fully offline**. No backend is needed for learning, running code or tracking progress. Rust needs the optional Worker (or falls back to offline compiler guidance).

</details>

<details>
<summary><b>🔶 Kiln Academy (Next.js + PostgreSQL)</b></summary>

```bash
cd interactive-coding-academy-development
npm install

# 1. point to your database
echo 'DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db' > .env

# 2. create the tables from src/db/schema.ts
npx drizzle-kit push

# 3. run
npm run dev        # http://localhost:3000
```

| Script | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build and serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `node -r sucrase/register scripts/validate-curriculum.ts` | **Curriculum check**: every reference solution must pass every test, and every starter must fail |

</details>

---

## 🏗 Architecture

### Lattice Academy

```mermaid
flowchart LR
  subgraph Browser
    UI[React views<br/>Map · Lesson · Playground · Assess · Library]
    Store[(localStorage<br/>progress · drafts · history)]
    Runner{{LanguageRunner}}
    JS[JS worker<br/>native V8]
    TS[TS worker<br/>tsc check + transpile]
    PY[Python worker<br/>Pyodide / WASM]
    RS[Rust worker]
  end
  subgraph Cloudflare[Cloudflare · optional]
    W[Worker /api/*]
    D1[(D1)]
    RP[Rust Playground<br/>compatible upstream]
  end
  UI --> Store
  UI --> Runner
  Runner --> JS & TS & PY & RS
  RS -->|POST /api/rust/execute| W
  W --> RP
  UI -.->|sync · attempts · share| W
  W --> D1
```

- **One adapter boundary**: the UI only talks to `LanguageRunner`; each language is a lazily loaded, inline Web Worker.
- **Heavy runtimes load on first run**, so idle tabs cost nothing.
- **Type-checking works offline**: the TypeScript worker bundles its `lib.d.ts` files.
- **Single-file build** via `vite-plugin-singlefile`; the Worker serves it as a SPA and only runs first for `/api/*`.

### Kiln Academy

```mermaid
flowchart LR
  subgraph Client
    Pages[Next.js pages<br/>Home · Lesson · Playground · Assessment]
    LS[(Local store<br/>+ sync queue)]
    WR[Web Worker<br/>runner-worker.js]
  end
  subgraph Server[Server · choose one]
    NX[Next.js route handlers]
    PG[(PostgreSQL<br/>Drizzle ORM)]
    CW[Cloudflare Worker]
    D1[(D1)]
  end
  Pages --> LS
  Pages -->|Sucrase transpile| WR
  LS -.->|x-client-id| NX --> PG
  LS -.->|same contract| CW --> D1
```

- **Same API contract on both backends**, so you can swap Postgres for D1 without touching the client.
- **Idempotent pushes**: every submission and assessment carries a device-minted `client_ref`.
- **Pluggable runners**: implement `RunnerAdapter` and call `registerRunner()` to add a language (e.g. Pyodide).
- Tests are JS expressions evaluated **inside the learner's closure**, so they can call anything the learner declared.

### Project layout

<details>
<summary><b>🔷 Lattice Academy</b></summary>

```text
flagship-coding-academy-architecture/
├── src/
│   ├── views/          SkillMap · Lesson · Playground · Assessment · Library · Share · Settings
│   ├── components/     SplitPane · OutputPanel · HintDrawer · ui
│   ├── editor/         CodeEditor · syntax highlighter
│   ├── runner/         host · exec · workers/{js,ts,py,rust}.worker.ts
│   ├── curriculum/     modules · challenges · reference · helpers
│   ├── exporters/      slides · bundle · tools · actions
│   ├── lib/            store · router · scoring · api · hooks · download
│   └── types.ts
├── worker/index.ts     Cloudflare Worker API
├── schema.sql          D1 schema
└── wrangler.toml
```

</details>

<details>
<summary><b>🔶 Kiln Academy</b></summary>

```text
interactive-coding-academy-development/
├── src/
│   ├── app/            pages (/, /lesson/[id], /playground, /assessment) + api/*
│   ├── components/     AppShell · LessonView · ChallengeWorkspace · ResultsPanel · SkillMap · …
│   ├── lib/            curriculum/{basic,intermediate,advanced,assessment} · runner · scoring · store · sync
│   ├── db/             Drizzle schema + pg pool
│   └── server/         request validation
├── public/runner-worker.js   sandboxed runner
├── cloudflare/         worker.ts · schema.sql · wrangler.toml
├── scripts/            validate-curriculum.ts
└── drizzle.config.json
```

</details>

---

## 🎯 Scoring

<table>
<tr>
<th>🔷 Lattice: per challenge (0–100)</th>
<th>🔶 Kiln: per assessment item (0–1)</th>
</tr>
<tr>
<td valign="top">

```text
score = 60 × visible-pass ratio
      + 25 × hidden-pass ratio
      + 15 × speed × both ratios
      − 3 per hint (max 9)
      − 2 per TS type error (max 10)
```

Speed budgets scale per runtime (JS/TS ×1, Rust ×3, Python ×6), because Pyodide and debug-build Rust are legitimately slower than V8.

</td>
<td valign="top">

```text
score = 0.5 × correctness   (visible tests)
      + 0.3 × edge cases    (hidden tests)
      + 0.2 × speed         (perf tests)
```

Overall results weight tiers **1× / 1.5× / 2×** (basic / intermediate / advanced). A tier average of **≥ 60%** moves your placement up a level.

</td>
</tr>
</table>

After an assessment, the weakest topic decides your recommended module, with a reason such as *"passed the examples but missed hidden edge cases"* or *"was correct but too slow on large inputs"*.

---

## 🔌 API

Both backends are **optional**. Without them the app stays fully local.

<details>
<summary><b>🔷 Lattice Worker</b></summary>

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/health` | Status, version, D1 binding |
| `GET` `PUT` | `/api/progress/:syncId` | Anonymous progress sync |
| `POST` | `/api/attempts` | Record a skill-test attempt |
| `GET` | `/api/attempts/:syncId` | Attempt history |
| `POST` | `/api/share` | Create a public solution link (`d-…`) |
| `GET` | `/api/share/:id` | Fetch a shared solution |
| `POST` | `/api/rust/execute` | Sandboxed `rustc` proxy (client only controls `code`) |

Guard rails: CORS, per-IP/minute **rate limiting** in D1, and payload caps (progress 400 KB · share 60 KB · Rust 200 KB).

</details>

<details>
<summary><b>🔶 Kiln API</b> <i>(Next.js route handlers or Cloudflare Worker)</i></summary>

All requests send an `x-client-id` header.

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/state` | `{ progress, submissions, assessments }` |
| `PUT` | `/api/progress` | Merge-upsert one or many progress rows |
| `POST` | `/api/submissions` | Append run/submit history (idempotent) |
| `POST` | `/api/assessments` | Append assessment attempts (idempotent) |
| `GET` | `/api/health` | Liveness check |

</details>

### Data model

| Table | Lattice (D1) | Kiln (Postgres / D1) |
|---|---|---|
| `progress` | one JSON document per sync code | one row per `(client_id, module_id)` |
| `attempts` / `submissions` | pass count, total, score, ms, language | run/submit kind, code, duration |
| `assessments` | n/a (stored in `attempts`) | score, correctness, edge cases, speed, level, breakdown |
| `shared_solutions` | public code snippets | n/a |
| `rate_limits` | per-IP buckets | n/a |

---

## ☁️ Deploy to Cloudflare

```bash
# Lattice
cd flagship-coding-academy-architecture
wrangler d1 create lattice                      # paste the id into wrangler.toml
wrangler d1 execute lattice --file=./schema.sql --remote
npm run build && wrangler deploy

# Kiln (Worker flavour)
cd interactive-coding-academy-development
wrangler d1 create kiln-db                      # paste the id into cloudflare/wrangler.toml
wrangler d1 execute kiln-db --file=cloudflare/schema.sql --remote
# build the front end to ../out, then:
wrangler deploy --config cloudflare/wrangler.toml
```

> [!NOTE]
> Replace `REPLACE_WITH_YOUR_D1_ID` / `REPLACE_WITH_YOUR_D1_DATABASE_ID` in each `wrangler.toml`.
> Self-hosting the Rust compiler? Set `RUST_UPSTREAM` to your Playground-compatible service.

---

## 🔒 Privacy &amp; Safety

- **No accounts, no emails.** Identity is an anonymous sync code or device UUID.
- Learner code runs in a **throwaway Web Worker** and is terminated on timeout, so infinite loops can't freeze the page.
- The Rust endpoint pins every compiler option server-side; clients can only send `code`.
- Request bodies are size-limited and validated before touching the database.

---

## 🛠 Tech Stack

| Layer | Lattice | Kiln |
|---|---|---|
| UI | React 19.2 · Framer Motion · Lucide | React 19.2 · Framer Motion · Lucide |
| Build | Vite 7 · `@tailwindcss/vite` | Next.js 16 · `@tailwindcss/postcss` |
| Language tooling | TypeScript 5.9 | TypeScript 5.9 · Sucrase · ESLint 9 |
| Data | Cloudflare D1 | PostgreSQL (`pg` + Drizzle ORM 0.45) · D1 |
| Utilities | `clsx` · `tailwind-merge` | `dotenv` |

---

## 🗺 Roadmap Ideas

- [ ] Pyodide runner for Kiln (the adapter registry is already in place)
- [ ] More challenges per tier in Lattice's bank (currently 3 per tier)
- [ ] Optional auth provider id passed through `x-client-id`
- [ ] Self-hosted Rust sandbox

---

<div align="center">

**Built for learners who want to *run* the code, not just read it.**

<sub>Lattice Academy · Kiln Academy</sub>

<br/>

With love by **Fariz Tiger** ❤️

</div>
