import type { Lang, Module } from "@/types";
import { LANGS, LANG_META, TIER_META } from "@/types";
import { ALGORITHMS, BRIDGES, STRUCTURES } from "@/curriculum/reference";
import { CHALLENGE_BY_ID } from "@/curriculum/challenges";
import { escapeHtml, highlightHtml, TOKEN_CSS } from "@/editor/highlight";
import { inlineHtml } from "./slides";

const mdFence: Record<Lang, string> = { js: "js", ts: "ts", py: "python", rs: "rust" };

const TOOL_CSS = `
:root{--bg:#0b0e14;--fg:#eef1f7;--mut:#8190aa;--acc:#818cf8;--card:#0f131b;--bd:#283142;--ok:#34d399;--warn:#fbbf24;--bad:#fb7185}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.6 "Plus Jakarta Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1120px;margin:0 auto;padding:32px 20px 64px}
h1{font-size:2rem;letter-spacing:-.03em;margin:.2em 0}h2{font-size:1.15rem;margin:2em 0 .6em;letter-spacing:-.01em}h3{font-size:.95rem;margin:1.2em 0 .4em}
.eyebrow{font:600 11px "JetBrains Mono",ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--acc)}
.mut{color:var(--mut)}table{border-collapse:collapse;width:100%;font-size:13.5px}th,td{border:1px solid var(--bd);padding:7px 10px;text-align:left}th{background:#131822;font-weight:600}
td.n,th.n{font-family:"JetBrains Mono",ui-monospace,monospace;font-variant-numeric:tabular-nums}
code,pre{font-family:"JetBrains Mono",ui-monospace,Menlo,Consolas,monospace;font-variant-ligatures:normal}
pre{margin:0;background:#07090d;border:1px solid var(--bd);border-radius:8px;padding:10px 12px;font-size:12.5px;line-height:1.6;overflow:auto}
p code,li code,td code{background:#1c2330;border:1px solid var(--bd);border-radius:5px;padding:0 .3em;font-size:.88em}
.grid{display:grid;gap:12px}.g4{grid-template-columns:repeat(4,minmax(0,1fr))}@media(max-width:900px){.g4{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.g4{grid-template-columns:1fr}}
.card{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:14px;break-inside:avoid}
.tag{display:inline-block;font:600 11px "JetBrains Mono",ui-monospace,monospace;border:1px solid;border-radius:6px;padding:1px 6px;margin-right:6px}
.bar{height:10px;border-radius:5px;background:var(--acc);min-width:3px;transition:width .25s}
.row{display:grid;grid-template-columns:96px 1fr 150px;gap:12px;align-items:center;padding:6px 0;border-bottom:1px solid #1c2330;font-size:13.5px}
.controls{display:flex;flex-wrap:wrap;gap:14px;align-items:center;background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:12px 14px}
input[type=range]{width:min(420px,100%);accent-color:var(--acc)}input[type=search],select{background:#131822;border:1px solid var(--bd);color:var(--fg);border-radius:8px;padding:6px 10px;font:inherit}
label{display:inline-flex;gap:6px;align-items:center;cursor:pointer}
details{border:1px solid var(--bd);border-radius:8px;padding:6px 10px;margin:6px 0;background:#0f131b}summary{cursor:pointer;font-weight:600}
ul{padding-left:1.2em;margin:.3em 0}.chip{display:inline-block;background:#131822;border:1px solid var(--bd);border-radius:999px;padding:1px 9px;font-size:12px;margin:2px 4px 2px 0}
${TOKEN_CSS}
@media print{body{background:#fff;color:#111}:root{--bg:#fff;--fg:#111;--card:#fff;--bd:#c9cfdb;--mut:#555}th{background:#eef0f6}pre{background:#f5f6fa;color:#111}.controls,.noprint{display:none!important}.card{box-shadow:none}details{display:block}details[open] summary~*,details summary~*{display:block}
.tok-kw{color:#6d28d9}.tok-str{color:#047857}.tok-num{color:#b45309}.tok-com{color:#6b7280}.tok-fn{color:#1d4ed8}.tok-ty{color:#a16207}.tok-bi{color:#be185d}.tok-mac{color:#1d4ed8}.tok-dec{color:#a16207}.tok-lt{color:#b45309}main{padding:0}h2{break-after:avoid}}`;

function page(title: string, eyebrow: string, intro: string, body: string, script = ""): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} — Lattice Academy</title><style>${TOOL_CSS}</style></head>
<body><main><div class="eyebrow">${escapeHtml(eyebrow)}</div><h1>${escapeHtml(title)}</h1><p class="mut">${intro}</p>
<p class="noprint"><button onclick="window.print()" style="background:#eef1f7;color:#0b0e14;border:0;border-radius:8px;padding:7px 14px;font:600 13px inherit;cursor:pointer">Print / save as PDF</button></p>
${body}
<p class="mut" style="margin-top:3em;font-size:12px">Generated offline by Lattice Academy — free and open access. Works without a network connection.</p></main>
${script ? `<script>${script}</script>` : ""}</body></html>`;
}

/* ------------------------------- Big-O sheet ------------------------------- */

export function bigOSheetHtml(): string {
  const body = `
<h2>Growth calculator</h2>
<div class="controls"><label>Input size <b>n</b> = <output id="nv" class="n" style="font-family:'JetBrains Mono',monospace">1,000</output></label>
<input id="n" type="range" min="0" max="60" value="30" aria-label="Input size on a logarithmic scale">
<label>Machine speed <select id="spd"><option value="1e7">10 M ops/s (slow interpreter)</option><option value="1e8" selected>100 M ops/s (typical)</option><option value="1e9">1 G ops/s (tuned native)</option></select></label></div>
<div id="rows" style="margin-top:10px"></div>
<p class="mut" style="font-size:12.5px">Bar length is log₁₀(operations). A red row would not finish in under a minute at the selected speed — that is what a time-limit-exceeded verdict means.</p>
<h2>Data structure operations</h2>
<table><thead><tr><th>Structure</th><th class="n">Access</th><th class="n">Search</th><th class="n">Insert</th><th class="n">Remove</th></tr></thead><tbody>
${STRUCTURES.map((s) => `<tr><td>${escapeHtml(s.name)}</td><td class="n">${s.access}</td><td class="n">${s.search}</td><td class="n">${s.insert}</td><td class="n">${s.remove}</td></tr>`).join("")}
</tbody></table><p class="mut" style="font-size:12.5px">* amortized O(1) at the end, O(n) in the middle · † given a reference to the node</p>
<h2>Algorithms</h2>
<table><thead><tr><th>Algorithm</th><th class="n">Best</th><th class="n">Average</th><th class="n">Worst</th><th class="n">Space</th><th>Notes</th></tr></thead><tbody>
${ALGORITHMS.map((a) => `<tr><td>${escapeHtml(a.name)}</td><td class="n">${a.best}</td><td class="n">${a.average}</td><td class="n">${a.worst}</td><td class="n">${a.space}</td><td>${escapeHtml(a.note)}</td></tr>`).join("")}
</tbody></table>
<h2>Rules of thumb</h2>
<ul><li>Drop constants and lower-order terms: 3n² + 10n + 7 → O(n²).</li><li>Sequential steps add; nested loops multiply.</li><li>Halving the input each step gives O(log n).</li><li>Recursion that branches twice per level with no caching is O(2ⁿ) — memoize it.</li><li>Typical contest/judge budget: about 10⁸ simple operations per second.</li></ul>`;
  const script = `(function(){var C=[['O(1)',function(){return 1},'#34d399'],['O(log n)',function(n){return Math.log2(Math.max(n,1))},'#5eead4'],['O(n)',function(n){return n},'#60a5fa'],['O(n log n)',function(n){return n*Math.log2(Math.max(n,1))},'#fbbf24'],['O(n²)',function(n){return n*n},'#fb923c'],['O(2ⁿ)',function(n){return Math.pow(2,n)},'#fb7185']];
function fmt(x){if(!isFinite(x))return '∞';if(x<1e6)return Math.round(x).toLocaleString();return x.toExponential(2).replace('e+','×10^')}
function dur(s){if(s<1e-3)return '< 1 ms';if(s<1)return (s*1000).toFixed(1)+' ms';if(s<120)return s.toFixed(1)+' s';if(s<7200)return (s/60).toFixed(1)+' min';if(s<172800)return (s/3600).toFixed(1)+' h';if(s<3.15e7*2)return (s/86400).toFixed(0)+' days';if(s<3.15e12)return (s/3.15e7).toFixed(0)+' years';return 'longer than the age of the universe'}
var n=document.getElementById('n'),nv=document.getElementById('nv'),sp=document.getElementById('spd'),rows=document.getElementById('rows');
function draw(){var N=Math.max(1,Math.round(Math.pow(2,n.value/3)));nv.textContent=N.toLocaleString();var speed=+sp.value;var h='';
C.forEach(function(c){var ops=c[1](Math.min(N,c[0]==='O(2ⁿ)'?Math.min(N,1100):N));if(c[0]==='O(2ⁿ)'&&N>1023)ops=Infinity;var t=ops/speed;var w=isFinite(ops)?Math.min(100,Math.max(1,Math.log10(Math.max(ops,1))/Math.log10(1e18)*100)):100;var bad=t>60;
h+='<div class="row"><b style="color:'+c[2]+';font-family:JetBrains Mono,monospace">'+c[0]+'</b><div><div class="bar" style="width:'+w+'%;background:'+(bad?'#fb7185':c[2])+'"></div></div><span class="n" style="font-family:JetBrains Mono,monospace;color:'+(bad?'#fb7185':'inherit')+'">'+fmt(ops)+' ops · '+dur(t)+'</span></div>'});rows.innerHTML=h}
n.oninput=draw;sp.onchange=draw;draw()})();`;
  return page("Big-O Complexity Sheet", "Companion tool · algorithms", "Interactive growth calculator plus the reference tables you will reach for in every university algorithms course.", body, script);
}

export function bigOSheetMd(): string {
  return `# Big-O Complexity Sheet\n\n## Data structures\n\n| Structure | Access | Search | Insert | Remove |\n|---|---|---|---|---|\n${STRUCTURES.map((s) => `| ${s.name} | ${s.access} | ${s.search} | ${s.insert} | ${s.remove} |`).join("\n")}\n\n\\* amortized O(1) at the end · † given a node reference\n\n## Algorithms\n\n| Algorithm | Best | Average | Worst | Space | Notes |\n|---|---|---|---|---|---|\n${ALGORITHMS.map((a) => `| ${a.name} | ${a.best} | ${a.average} | ${a.worst} | ${a.space} | ${a.note} |`).join("\n")}\n`;
}

/* ---------------------------- Syntax translation card ---------------------------- */

export function translationCardHtml(): string {
  const body = `
<div class="controls noprint"><input id="q" type="search" placeholder="Filter concepts… (e.g. map, error)" aria-label="Filter concepts">
${LANGS.map((l) => `<label><input type="checkbox" class="lg" value="${l}" checked> <span class="tag" style="color:${LANG_META[l].color};border-color:${LANG_META[l].color}55">${LANG_META[l].short}</span></label>`).join("")}</div>
<div id="cards">${BRIDGES.map(
    (b) => `<section class="card" data-key="${escapeHtml((b.concept + " " + b.note).toLowerCase())}" style="margin-top:12px"><h3 style="margin-top:0">${escapeHtml(b.concept)}</h3><p class="mut" style="margin:.2em 0 .8em;font-size:13px">${escapeHtml(b.note)}</p>
<div class="grid g4">${LANGS.map((l) => `<div data-lang="${l}"><span class="tag" style="color:${LANG_META[l].color};border-color:${LANG_META[l].color}55">${LANG_META[l].short}</span><pre><code>${highlightHtml(b.code[l], l)}</code></pre></div>`).join("")}</div></section>`,
  ).join("")}</div>`;
  const script = `(function(){var q=document.getElementById('q'),cards=[].slice.call(document.querySelectorAll('.card')),lg=[].slice.call(document.querySelectorAll('.lg'));
function ap(){var s=q.value.toLowerCase().trim(),on={};lg.forEach(function(c){on[c.value]=c.checked});cards.forEach(function(c){c.style.display=!s||c.getAttribute('data-key').indexOf(s)>=0?'':'none';[].slice.call(c.querySelectorAll('[data-lang]')).forEach(function(d){d.style.display=on[d.getAttribute('data-lang')]?'':'none'})});}
q.oninput=ap;lg.forEach(function(c){c.onchange=ap})})();`;
  return page("JS · TS · PY · RS Syntax Translation Card", "Companion tool · concept bridges", "The same idea, four languages, side by side. Filter by concept or hide languages you are not studying.", body, script);
}

export function translationCardMd(): string {
  return `# JS · TS · PY · RS Syntax Translation Card\n\n${BRIDGES.map((b) => `## ${b.concept}\n\n_${b.note}_\n\n${LANGS.map((l) => `**${LANG_META[l].label}**\n\n\`\`\`${mdFence[l]}\n${b.code[l]}\n\`\`\``).join("\n\n")}`).join("\n\n")}\n`;
}

/* ------------------------------ Exam-prep sheet ------------------------------ */

export function examSheetHtml(modules: Module[], title: string): string {
  const body = modules
    .map((m) => {
      const labs = m.labs.map((id) => CHALLENGE_BY_ID[id]).filter(Boolean);
      return `<h2>${escapeHtml(m.title)} <span class="tag" style="color:${LANG_META[m.lang].color};border-color:${LANG_META[m.lang].color}55">${LANG_META[m.lang].short}</span><span class="chip">${TIER_META[m.tier].label}</span><span class="chip">${m.minutes} min</span></h2>
<p class="mut">${inlineHtml(m.blurb)}</p>
<div class="grid" style="grid-template-columns:1fr 1fr"><div class="card"><h3 style="margin-top:0">You should be able to</h3><ul>${m.outcomes.map((o) => `<li>${inlineHtml(o)}</li>`).join("")}</ul></div>
<div class="card"><h3 style="margin-top:0">Pitfalls the exam loves</h3><ul>${m.pitfalls.map((o) => `<li>${inlineHtml(o)}</li>`).join("")}</ul></div></div>
<h3>Key concepts</h3><p>${m.concepts.map((c) => `<span class="chip">${escapeHtml(c)}</span>`).join("")}</p>
<h3>Worked snippets</h3>${m.sections.filter((s) => s.code).slice(0, 2).map((s) => `<p style="margin:.6em 0 .3em"><b>${escapeHtml(s.title)}</b></p><pre><code>${highlightHtml(s.code!, m.lang)}</code></pre>`).join("")}
<h3>Self-test</h3>${m.quiz.map((q) => `<details><summary>${inlineHtml(q.q)}</summary><p>${inlineHtml(q.a)}</p></details>`).join("")}
<h3>Lab targets</h3><table><thead><tr><th>Problem</th><th>Topic</th><th class="n">Time</th><th class="n">Space</th></tr></thead><tbody>${labs.map((c) => `<tr><td>${escapeHtml(c.title)}</td><td>${escapeHtml(c.topic)}</td><td class="n">${c.bigO.time}</td><td class="n">${c.bigO.space}</td></tr>`).join("")}</tbody></table>`;
    })
    .join("");
  return page(title, "Exam-prep summary", "Printable one-glance revision sheet: outcomes, pitfalls, worked code and self-test questions (click a question to reveal its answer).", body);
}

export function examSheetMd(modules: Module[], title: string): string {
  return `# ${title}\n\n${modules
    .map(
      (m) =>
        `## ${m.title} (${LANG_META[m.lang].label} · ${TIER_META[m.tier].label})\n\n${m.blurb}\n\n**Outcomes**\n\n${m.outcomes.map((o) => `- ${o}`).join("\n")}\n\n**Pitfalls**\n\n${m.pitfalls.map((o) => `- ${o}`).join("\n")}\n\n**Concepts:** ${m.concepts.join(", ")}\n\n**Self-test**\n\n${m.quiz.map((q, i) => `${i + 1}. ${q.q}\n   - *Answer:* ${q.a}`).join("\n")}\n`,
    )
    .join("\n")}`;
}
