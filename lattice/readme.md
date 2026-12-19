<div align="center">

<img src="./assets/banner.svg" alt="Lattice Academy" width="100%"/>

<br/>

**Learn JavaScript, TypeScript, Python and Rust by running real code in your browser.**
Lessons → challenges → hidden-test grading → skill assessment → exportable study material.

<br/>

![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646cff?style=for-the-badge&logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4.1-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-f38020?style=for-the-badge&logo=cloudflare&logoColor=white)

[**Overview**](#-overview) ·
[**Features**](#-features) ·
[**Curriculum**](#-curriculum) ·
[**Quick Start**](#-quick-start) ·
[**Architecture**](#-architecture) ·
[**Scoring**](#-scoring) ·
[**API**](#-api) ·
[**Deploy**](#-deploy-to-cloudflare)

</div>

---

## ✨ Overview

**Lattice Academy** is a single-page learning platform where every concept comes with code you can run immediately. Challenges are graded by visible **and** hidden tests, so you practise edge cases, not just the happy path.

- 🧪 **Real execution**: each language runs in its own sandboxed Web Worker with a hard timeout.
- 🌐 **Four languages**: JavaScript, TypeScript (with type-checking), Python (WebAssembly) and Rust.
- 🪜 **Three tiers**: Basic (zero experience), Intermediate (project and lab ready), Advanced (university CS and systems).
- 📴 **Offline-first**: progress lives in `localStorage`. The backend is optional and anonymous.
- 📦 **One file**: the production build is a single self-contained `index.html`.

---

## 🚀 Features

<table>
<tr>
<td width="50%" valign="top">

### 🗺 Skill Map
A visual overview of every language and tier, showing what you have read, attempted and passed.

### 📚 Lessons
Sections with explanations, runnable code, pitfalls, quiz questions and lab suggestions.

### 🏋️ Playground
Split-pane editor and results with per-test timing, console output, diagnostics and **three-step hints**.

</td>
<td width="50%" valign="top">

### 📝 Assessment
Pick a plan, solve against the clock, and get a topic breakdown plus a recommended module.

### 📚 Library
Export lessons as **HTML slide decks** (keyboard navigation, speaker notes, print-to-PDF) or **Marp / Slidev Markdown**. Also includes reference pages for algorithms, data structures and cross-language bridges.

### 🔗 Share
Publish a solution as a public link (needs the optional Worker).

</td>
</tr>
</table>

Also included: a settings dialog (run and cold-start timeouts, Rust endpoint, API base), a skip-to-content link and keyboard-friendly navigation.

---

## 🧩 Curriculum

| Tier | Focus | Lab challenges |
|---|---|---|
| 🟢 **Basic** | Values, decisions, loops, functions, arrays, objects, reading errors | `fizz-buzz` · `sum-even-squares` · `is-palindrome` |
| 🟡 **Intermediate** | Closures, functional pipelines, async, error handling, recursion, data structures | `balanced-brackets` · `two-sum` · `parse-and-sum` |
| 🔴 **Advanced** | Memoization, graph search, complexity and systems thinking | `fib-memo` · `shortest-path` · `count-islands` |

Every language has all three tiers, giving **12 modules**: `js-basic`, `js-intermediate`, `js-advanced`, `ts-*`, `py-*`, `rs-*`.
Each challenge ships with starter code idioms for all four languages, reference solutions, hints, Big-O notes, and visible plus hidden tests.

### Runtimes

| Language | Runtime | Notes |
|---|---|---|
| **JavaScript** | Web Worker, native V8 | Instant |
| **TypeScript** | Web Worker, `tsc` type-check and transpile | Bundled `lib.d.ts`, so it works offline |
| **Python** | Web Worker, Pyodide (WebAssembly) | Loaded from a CDN on first run |
| **Rust** | Web Worker, remote `rustc` sandbox | Needs the Worker proxy, otherwise shows offline compiler guidance |

---

## ⚡ Quick Start

> Requires **Node.js 20+** and npm.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # → dist/index.html (single file)
npm run preview
```

No backend is needed for learning, running JS/TS/Python, or tracking progress.

### Routes

| Path | View |
|---|---|
| `/map` | Skill map (default) |
| `/lesson/:id` | Lesson, e.g. `/lesson/js-basic` |
| `/play/:challengeId?lang=js` | Playground |
| `/assess` | Skill assessment |
| `/library` | Slides and reference exports |
| `/share/:token` | Shared solution |

---

## 🏗 Architecture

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

- **One adapter boundary**: the UI only talks to `LanguageRunner`.
- **Lazy runtimes**: heavy workers load on first run, so idle tabs cost nothing.
- **SPA + API in one Worker**: static assets are served directly, and the Worker runs first only for `/api/*`.

<details>
<summary><b>📁 Project layout</b></summary>

```text
.
├── src/
│   ├── views/          SkillMap · Lesson · Playground · Assessment · Library · Share · Settings
│   ├── components/     SplitPane · OutputPanel · HintDrawer · ui
│   ├── editor/         CodeEditor · syntax highlighter
│   ├── runner/         host · exec · rustTools · workers/{js,ts,py,rust}.worker.ts
│   ├── curriculum/     modules · challenges · reference · helpers
│   ├── exporters/      slides · bundle · tools · actions
│   ├── lib/            store · router · scoring · api · hooks · download
│   ├── utils/cn.ts
│   └── types.ts
├── worker/index.ts     Cloudflare Worker API
├── schema.sql          D1 schema
├── wrangler.toml
└── vite.config.ts
```

</details>

---

## 🎯 Scoring

Each challenge is scored from 0 to 100:

```text
score = 60 × visible-pass ratio
      + 25 × hidden-pass ratio
      + 15 × speed × both ratios
      − 3 per hint used (max 9)
      − 2 per TypeScript type error (max 10)
```

Speed budgets scale per runtime (JS and TS ×1, Rust ×3, Python ×6), because Pyodide and debug-build Rust are slower than V8. A challenge counts as **passed** only when every test passes with zero type errors.

### Assessment plans

| Plan | Problems | Time | Best for |
|---|---|---|---|
| ⚡ **Quick placement** | 3 (one per tier) | 20 min | Finding your starting point |
| 📊 **Standard** | 6 (two per tier) | 40 min | A reliable topic breakdown |
| 🎓 **Full exam** | 9 (the whole bank) | 60 min | University-style coverage |

Placement: a Basic average below 60 places you at Basic, then Intermediate below 60 at Intermediate, otherwise Advanced. The recommended module comes from your weakest topic.

---

## 🔌 API

The Worker is **optional**. Without it, the app stays fully local.

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/health` | Status, version, D1 binding |
| `GET` `PUT` | `/api/progress/:syncId` | Anonymous progress sync |
| `POST` | `/api/attempts` | Record a skill-test attempt |
| `GET` | `/api/attempts/:syncId` | Attempt history |
| `POST` | `/api/share` | Create a public solution link |
| `GET` | `/api/share/:id` | Fetch a shared solution |
| `POST` | `/api/rust/execute` | Sandboxed `rustc` proxy (client controls only `code`) |

Guard rails: CORS, per-IP per-minute **rate limiting** in D1, and payload caps (progress 400 KB · share 60 KB · Rust 200 KB).

### D1 tables

| Table | Purpose |
|---|---|
| `progress` | One JSON document per anonymous sync code (`LT-XXXXXX`) |
| `attempts` | Challenge results: language, pass count, score, time |
| `shared_solutions` | Public code snippets (ids prefixed `d-`) |
| `rate_limits` | Per-IP, per-minute buckets |

---

## ☁️ Deploy to Cloudflare

```bash
wrangler d1 create lattice                         # paste the id into wrangler.toml
wrangler d1 execute lattice --file=./schema.sql --remote
npm run build
wrangler deploy
```

> [!NOTE]
> Replace `REPLACE_WITH_YOUR_D1_ID` in `wrangler.toml`.
> To self-host the Rust compiler, set `RUST_UPSTREAM` to a Rust Playground-compatible service.

---

## 🔒 Privacy &amp; Safety

- **No accounts, no emails.** Sync uses an anonymous code.
- Learner code runs in a **throwaway Web Worker** that is terminated on timeout.
- The Rust endpoint pins every compiler option server-side.
- Request bodies are size-limited and validated.

---

## 🛠 Tech Stack

React 19.2 · Vite 7 · TypeScript 5.9 · Tailwind CSS 4.1 · Framer Motion · Lucide · Plus Jakarta Sans · JetBrains Mono · Pyodide · Cloudflare Workers + D1

---

<div align="center">

**Built for learners who want to *run* the code, not just read it.**

<sub>Lattice Academy</sub>

<br/>

With love by **Fariz Tiger** ❤️

</div>
