<div align="center">

<img src="./assets/banner.svg" alt="Kiln Academy" width="100%"/>

<br/>

**An interactive JavaScript & TypeScript academy that teaches by running your code.**
Lessons with live snippets → graded challenges → a timed skill test that tells you what to study next.

<br/>

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4.1-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-D1-f38020?style=for-the-badge&logo=cloudflare&logoColor=white)

[**Overview**](#-overview) ·
[**Features**](#-features) ·
[**Curriculum**](#-curriculum) ·
[**Quick Start**](#-quick-start) ·
[**Architecture**](#-architecture) ·
[**Scoring**](#-scoring) ·
[**API**](#-api) ·
[**Deploy**](#-deploy)

</div>

---

## ✨ Overview

**Kiln Academy** pairs every lesson with a hands-on challenge. Your code runs in a sandboxed Web Worker, and tests are evaluated inside **your own closure**, so they can call anything you declared.

- 🧪 **Run or Submit**: try code freely, then submit for grading with hidden edge-case tests.
- 💡 **Three progressive hints** per challenge (nudge, clue, plan).
- ⏱ **30-minute skill test** with a topic breakdown and a recommended next module.
- 🔄 **Local-first with optional sync**: works without a server, and syncs by anonymous device ID when a backend is available.
- 🐘 **Your choice of backend**: Next.js + PostgreSQL, or a Cloudflare Worker + D1 with the same API.

---

## 🚀 Features

<table>
<tr>
<td width="50%" valign="top">

### 📚 Lessons
- Text, **mental models**, tips and warnings
- **Live snippets** you can edit and run inline
- Prerequisite-aware module order

### 🏋️ Challenge workspace
- Split-pane editor and results
- Visible tests, hidden edge cases and **performance tests** with time budgets
- Console output and readable errors with stack frames
- JavaScript and TypeScript starters

</td>
<td width="50%" valign="top">

### 📝 Skill assessment
- Six problems across three tiers in 30 minutes
- Scores for correctness, edge cases and speed
- Placement level and a recommended module

### 🗺 Skill map and progress
- Per-module lesson and challenge completion
- Best test pass count and hints used
- Sync status indicator: local, syncing, synced or offline

</td>
</tr>
</table>

---

## 🧩 Curriculum

| Tier | Module | Challenge |
|---|---|---|
| 🟢 **Basic** | Values, Types & Decisions | Classify any value |
| | Loops & Functions | FizzBuzz, the honest version |
| | Arrays & Objects | Word frequency counter |
| 🟡 **Intermediate** | Closures & State Patterns | Build a mini state store |
| | Array Pipelines: map, filter, reduce | Summarize paid orders |
| | Promises, async/await & Errors | Retry |
| | Recursion & Data Structures | Is balanced |
| 🔴 **Advanced** | Complexity & Profiling | Two sum |
| | Graph & Tree Traversal | Shortest path |
| | Dynamic Programming & Memoization | Coin change |
| | Event Emitters & Concurrency | Event emitter |

**11 modules**, each with a lesson and a challenge.

### Assessment bank

| Tier | Items |
|---|---|
| 🟢 Basic | Palindrome check · Second largest |
| 🟡 Intermediate | Group by · Flatten |
| 🔴 Advanced | Longest unique substring · Count islands |

---

## ⚡ Quick Start

> Requires **Node.js 20+**, npm and a running **PostgreSQL** instance.

```bash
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

### Routes

| Path | View |
|---|---|
| `/` | Home and skill map |
| `/lesson/[id]` | Lesson |
| `/playground` · `/playground/[id]` | Challenge workspace |
| `/assessment` | Timed skill test |

---

## 🏗 Architecture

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

- **Same API contract on both backends**, so you can swap Postgres for D1 without changing the client.
- **Idempotent pushes**: every submission and assessment carries a device-minted `client_ref`.
- **Pluggable runners**: implement `RunnerAdapter` and call `registerRunner()` to add a language, for example Pyodide.
- **Hard timeouts**: the worker is terminated if code runs too long, with a hint about infinite loops or missing base cases.

<details>
<summary><b>📁 Project layout</b></summary>

```text
.
├── src/
│   ├── app/              pages + api/{state,progress,submissions,assessments,health}
│   ├── components/       AppShell · LessonView · ChallengeWorkspace · ResultsPanel
│   │                     AssessmentView · SkillMap · PlaygroundView · HintDrawer
│   │                     LiveSnippet · CodeBlock · CodeEditor · ui/*
│   ├── lib/
│   │   ├── curriculum/   basic · intermediate · advanced · assessment · helpers
│   │   ├── runner/       index · workerRunner · transpile
│   │   └── scoring · store · sync · hooks · format · highlight · types
│   ├── db/               Drizzle schema + pg pool
│   └── server/           request validation
├── public/runner-worker.js
├── cloudflare/           worker.ts · schema.sql · wrangler.toml
├── scripts/              validate-curriculum.ts
└── drizzle.config.json
```

</details>

---

## 🎯 Scoring

Each assessment item is scored from 0 to 1:

```text
score = 0.5 × correctness   (visible tests)
      + 0.3 × edge cases    (hidden tests)
      + 0.2 × speed         (performance tests)
```

| Speed vs. budget | Credit |
|---|---|
| ≤ 50% of budget | 1.0 |
| 50% to 100% | falls from 1.0 to 0.5 |
| Over budget (but correct) | 0.3 |

The overall result weights tiers **1× / 1.5× / 2×** (basic / intermediate / advanced). A tier average of **60% or more** moves your placement up a level.

After the test, the weakest topic decides the recommended module, with a reason such as *"passed the examples but missed hidden edge cases"* or *"was correct but too slow on large inputs"*.

---

## 🔌 API

All requests send an `x-client-id` header (an anonymous device UUID).

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/state` | `{ progress, submissions, assessments }` |
| `PUT` | `/api/progress` | Merge-upsert one or many progress rows |
| `POST` | `/api/submissions` | Append run/submit history (idempotent) |
| `POST` | `/api/assessments` | Append assessment attempts (idempotent) |
| `GET` | `/api/health` | Liveness check |

### Data model

| Table | Key columns |
|---|---|
| `progress` | `client_id` + `module_id`, lesson and challenge completion, best passed and total, hints used (0 to 3) |
| `submissions` | `client_ref` (idempotency), language, kind (`run` or `submit`), passed, counts, duration, code |
| `assessments` | score, correctness, edge cases, speed, level, JSON topic breakdown, recommended module |

PostgreSQL (Drizzle) and Cloudflare D1 share the same shape.

---

## ☁️ Deploy

### Cloudflare Worker + D1

```bash
wrangler d1 create kiln-db                        # paste the id into cloudflare/wrangler.toml
wrangler d1 execute kiln-db --file=cloudflare/schema.sql --remote
# build the front end into ../out, then:
wrangler deploy --config cloudflare/wrangler.toml
```

> [!NOTE]
> Replace `REPLACE_WITH_YOUR_D1_DATABASE_ID` in `cloudflare/wrangler.toml`.
> To use your own auth provider, send its user id as the `x-client-id` header.

### Next.js + PostgreSQL

Set `DATABASE_URL` in your host's environment, run `npx drizzle-kit push` once, then `npm run build && npm start`.

---

## 🔒 Privacy &amp; Safety

- **No accounts, no emails.** Identity is a device-generated UUID.
- Code runs in a **throwaway Web Worker** with a hard timeout.
- Request bodies are validated before touching the database.

---

## 🛠 Tech Stack

Next.js 16 · React 19.2 · TypeScript 5.9 · Tailwind CSS 4.1 · Framer Motion · Lucide · Sucrase · Drizzle ORM 0.45 · PostgreSQL (`pg`) · Cloudflare Workers + D1 · ESLint 9

---

<div align="center">

**Learn it. Run it. Prove it.**

<sub>Kiln Academy</sub>

<br/>

With love by **Fariz Tiger** ❤️

</div>
