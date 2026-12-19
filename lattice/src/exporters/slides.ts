import type { Lang, Module } from "@/types";
import { LANG_META, TIER_META } from "@/types";
import { CHALLENGE_BY_ID } from "@/curriculum/challenges";
import { fnName, makeStarter } from "@/curriculum/helpers";
import { MODULE_BY_ID } from "@/curriculum/modules";
import { escapeHtml, highlightHtml, TOKEN_CSS } from "@/editor/highlight";

export interface Slide {
  kind: "title" | "section" | "list" | "code" | "lab" | "divider";
  title: string;
  subtitle?: string;
  body?: string;
  bullets?: string[];
  code?: string;
  lang?: Lang;
  notes: string;
}

export interface Deck {
  title: string;
  subtitle: string;
  slides: Slide[];
}

const mdFence: Record<Lang, string> = { js: "js", ts: "ts", py: "python", rs: "rust" };

function moduleSlides(m: Module, includeTitle: boolean): Slide[] {
  const out: Slide[] = [];
  const meta = LANG_META[m.lang];
  if (includeTitle) {
    out.push({ kind: "title", title: m.title, subtitle: `${meta.label} · ${TIER_META[m.tier].label} · ~${Math.round(m.minutes / 60 * 10) / 10} h`, body: m.blurb, notes: `Welcome. This module is part of the open-access Lattice curriculum (${meta.label}, ${TIER_META[m.tier].label}). Estimated study time: ${m.minutes} minutes.` });
  } else {
    out.push({ kind: "divider", title: m.title, subtitle: `${meta.label} · ${TIER_META[m.tier].label}`, body: m.blurb, notes: `Section break: ${m.title}.` });
  }
  const prereq = m.prereqs.map((id) => MODULE_BY_ID[id]?.title).filter(Boolean) as string[];
  out.push({ kind: "list", title: "What you will be able to do", bullets: m.outcomes, subtitle: prereq.length ? `Recommended first: ${prereq.join(", ")}` : "No prerequisites", notes: "Read the outcomes aloud and ask learners which one they are least sure about." });
  out.push({ kind: "list", title: "Concept map", bullets: m.concepts, notes: "Each concept appears in a lesson section below and in at least one hands-on lab." });
  for (const s of m.sections) {
    out.push({ kind: s.code ? "code" : "section", title: s.title, body: s.body, code: s.code, lang: m.lang, notes: s.note });
  }
  out.push({ kind: "list", title: "Common pitfalls", bullets: m.pitfalls, notes: "Ask for a show of hands: who has hit one of these already?" });
  out.push({ kind: "list", title: "Check yourself", bullets: m.quiz.map((q) => q.q), notes: m.quiz.map((q, i) => `Q${i + 1} answer: ${q.a}`).join("\n") });
  const lab = CHALLENGE_BY_ID[m.labs[0]];
  if (lab) {
    out.push({ kind: "lab", title: `Lab: ${lab.title}`, body: lab.statement[0], code: makeStarter(lab, m.lang), lang: m.lang, bullets: lab.constraints, notes: `Hint 1: ${lab.hints.nudge}\nHint 2: ${lab.hints.clue}\nTarget complexity: time ${lab.bigO.time}, space ${lab.bigO.space}. Function to implement: ${fnName(lab, m.lang)}.` });
  }
  out.push({ kind: "list", title: "Recap", bullets: m.outcomes.map((o) => "✓ " + o), notes: `Next step: open the Skill Test Playground and complete the ${m.labs.length} labs for this module: ${m.labs.map((l) => CHALLENGE_BY_ID[l]?.title).join(", ")}.` });
  return out;
}

export function buildDeck(modules: Module[], title?: string): Deck {
  const slides = modules.flatMap((m, i) => moduleSlides(m, i === 0 && modules.length === 1));
  if (modules.length > 1) {
    slides.unshift({ kind: "title", title: title ?? "Track deck", subtitle: `${modules.length} modules · ${modules.reduce((n, m) => n + m.minutes, 0)} min of study`, body: modules.map((m) => m.title).join(" → "), notes: "Full-track lecture deck exported from Lattice Academy." });
  }
  return { title: title ?? modules[0].title, subtitle: modules.length === 1 ? `${LANG_META[modules[0].lang].label} · ${TIER_META[modules[0].tier].label}` : "Full track", slides };
}

/* ------------------------------ HTML ------------------------------ */

export function inlineHtml(text: string): string {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

const DECK_CSS = `
:root{--bg:#0b0e14;--fg:#eef1f7;--mut:#8190aa;--acc:#818cf8;--card:#131822;--bd:#283142}
*{box-sizing:border-box}html,body{margin:0;height:100%;background:var(--bg);color:var(--fg);font-family:"Plus Jakarta Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
.slide{display:none;position:absolute;inset:0 0 44px 0;padding:6vh 7vw 4vh;overflow:auto;flex-direction:column;justify-content:center;gap:1.2vh}
.slide.active{display:flex;animation:in .35s cubic-bezier(.2,.8,.2,1)}
@keyframes in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
h1{font-size:clamp(2rem,5.4vw,4.6rem);line-height:1.05;margin:.1em 0;letter-spacing:-.03em}
h2{font-size:clamp(1.5rem,3.4vw,2.8rem);margin:0 0 .3em;letter-spacing:-.02em}
.eyebrow{font:600 clamp(.7rem,1.1vw,.95rem)/1 "JetBrains Mono",ui-monospace,Menlo,monospace;color:var(--acc);text-transform:uppercase;letter-spacing:.14em}
p,li{font-size:clamp(1rem,1.85vw,1.55rem);line-height:1.55;color:#cbd3e1;max-width:62ch}
li{margin:.3em 0}ul{padding-left:1.2em}
.slide.divider{background:radial-gradient(circle at 20% 20%,#1a2040,var(--bg) 60%)}
code{font-family:"JetBrains Mono",ui-monospace,Menlo,Consolas,monospace;font-size:.88em;background:#1c2330;border:1px solid var(--bd);border-radius:6px;padding:.05em .35em;color:#eef1f7}
pre{margin:.5em 0;background:#07090d;border:1px solid var(--bd);border-radius:12px;padding:1.1em 1.3em;font:clamp(.78rem,1.4vw,1.15rem)/1.6 "JetBrains Mono",ui-monospace,Menlo,Consolas,monospace;overflow:auto;max-width:100%}
pre code{background:none;border:0;padding:0;font-size:1em}
.cols{display:grid;grid-template-columns:1fr 1.2fr;gap:3vw;align-items:start}
@media(max-width:800px){.cols{grid-template-columns:1fr}}
.notes{display:none;white-space:pre-wrap}
body.shownotes .slide.active .notes{display:block;position:fixed;left:0;right:0;bottom:44px;max-height:32vh;overflow:auto;background:rgba(3,5,10,.96);border-top:1px solid var(--bd);padding:12px 7vw;font-size:14px;line-height:1.5;color:#fbbf24}
.notes::before{content:"SPEAKER NOTES — ";font-weight:700;letter-spacing:.1em}
#hud{position:fixed;left:0;right:0;bottom:0;height:44px;display:flex;align-items:center;gap:12px;padding:0 16px;background:#07090d;border-top:1px solid var(--bd);font:12px "JetBrains Mono",ui-monospace,monospace;color:var(--mut)}
#hud button{background:#131822;border:1px solid var(--bd);color:var(--fg);border-radius:6px;padding:4px 10px;font:inherit;cursor:pointer}
#hud button:hover{border-color:var(--acc)}#prog{flex:1;height:3px;background:var(--bd);border-radius:2px;overflow:hidden}#bar{height:100%;width:0;background:var(--acc);transition:width .3s}
${TOKEN_CSS}
@media print{
@page{size:297mm 167mm;margin:0}
html,body{height:auto;background:#fff;color:#111}
.slide,.slide.divider{display:flex!important;position:relative;inset:auto;height:167mm;padding:14mm 18mm;overflow:hidden;break-after:page;page-break-after:always;background:#fff;animation:none}
h1,h2,strong{color:#0b0e14}p,li{color:#2a3140}.eyebrow{color:#4f46e5}
pre{background:#f5f6fa;border-color:#d5d9e4;color:#111}code{background:#eef0f6;border-color:#d5d9e4;color:#111}
.tok-kw{color:#6d28d9}.tok-str{color:#047857}.tok-num{color:#b45309}.tok-com{color:#6b7280}.tok-fn{color:#1d4ed8}.tok-ty{color:#a16207}.tok-bi{color:#be185d}.tok-mac{color:#1d4ed8}.tok-dec{color:#a16207}.tok-lt{color:#b45309}
#hud,body.shownotes .slide.active .notes,.notes{display:none!important}
}`;

const DECK_JS = `(function(){var s=[].slice.call(document.querySelectorAll('.slide')),i=0,c=document.getElementById('ctr'),b=document.getElementById('bar');
function show(n){i=Math.max(0,Math.min(s.length-1,n));s.forEach(function(e,k){e.classList.toggle('active',k===i)});c.textContent=(i+1)+' / '+s.length;b.style.width=((i+1)/s.length*100)+'%';try{history.replaceState(null,'','#'+(i+1))}catch(e){}}
function notes(){document.body.classList.toggle('shownotes')}
document.addEventListener('keydown',function(e){if(e.metaKey||e.ctrlKey||e.altKey)return;var k=e.key;
if(k==='ArrowRight'||k==='PageDown'||k===' '||k==='ArrowDown'){e.preventDefault();show(i+1)}
else if(k==='ArrowLeft'||k==='PageUp'||k==='ArrowUp'){e.preventDefault();show(i-1)}
else if(k==='Home')show(0);else if(k==='End')show(s.length-1);
else if(k==='n'||k==='N')notes();
else if(k==='f'||k==='F'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen()}});
document.getElementById('prev').onclick=function(){show(i-1)};document.getElementById('next').onclick=function(){show(i+1)};document.getElementById('nt').onclick=notes;
var x0=null;document.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});document.addEventListener('touchend',function(e){if(x0===null)return;var d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)show(i+(d<0?1:-1));x0=null});
show((parseInt(location.hash.slice(1),10)||1)-1)})();`;

function slideHtml(s: Slide): string {
  const eyebrow = s.subtitle ? `<div class="eyebrow">${escapeHtml(s.subtitle)}</div>` : "";
  const notes = `<aside class="notes">${escapeHtml(s.notes)}</aside>`;
  const bullets = s.bullets ? `<ul>${s.bullets.map((b) => `<li>${inlineHtml(b)}</li>`).join("")}</ul>` : "";
  const body = s.body ? `<p>${inlineHtml(s.body)}</p>` : "";
  const code = s.code && s.lang ? `<pre><code>${highlightHtml(s.code.trimEnd(), s.lang)}</code></pre>` : "";
  switch (s.kind) {
    case "title":
    case "divider":
      return `<section class="slide ${s.kind}">${eyebrow}<h1>${escapeHtml(s.title)}</h1>${body}${notes}</section>`;
    case "code":
      return `<section class="slide"><div class="eyebrow">${escapeHtml(s.lang ? LANG_META[s.lang].label : "")}</div><h2>${escapeHtml(s.title)}</h2><div class="cols"><div>${body}</div><div>${code}</div></div>${notes}</section>`;
    case "lab":
      return `<section class="slide"><div class="eyebrow">Hands-on lab</div><h2>${escapeHtml(s.title)}</h2><div class="cols"><div>${body}${bullets}</div><div>${code}</div></div>${notes}</section>`;
    default:
      return `<section class="slide">${eyebrow}<h2>${escapeHtml(s.title)}</h2>${body}${bullets}${notes}</section>`;
  }
}

export function deckToHtml(deck: Deck): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(deck.title)} — Lattice Academy deck</title>
<style>${DECK_CSS}</style></head>
<body>
${deck.slides.map(slideHtml).join("\n")}
<div id="hud"><button id="prev" aria-label="Previous slide">←</button><button id="next" aria-label="Next slide">→</button><span id="ctr">1 / ${deck.slides.length}</span><div id="prog"><div id="bar"></div></div><button id="nt" title="Toggle speaker notes (N)">Notes</button><span>←/→ navigate · N notes · F fullscreen · Ctrl+P → PDF</span></div>
<script>${DECK_JS}</script>
</body></html>`;
}

/* ----------------------------- Markdown ----------------------------- */

export function deckToMarkdown(deck: Deck): string {
  const front = `---
marp: true
theme: default
paginate: true
backgroundColor: "#0b0e14"
color: "#eef1f7"
title: "${deck.title.replace(/"/g, "'")}"
style: |
  section { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
  h1, h2 { color: #818cf8; }
  code { font-family: 'JetBrains Mono', monospace; }
  pre { background: #07090d; border: 1px solid #283142; border-radius: 10px; }
---
`;
  const body = deck.slides
    .map((s) => {
      const parts: string[] = [];
      parts.push(`${s.kind === "title" ? "#" : "##"} ${s.title}`);
      if (s.subtitle) parts.push(`*${s.subtitle}*`);
      if (s.body) parts.push(s.body);
      if (s.bullets) parts.push(s.bullets.map((b) => `- ${b}`).join("\n"));
      if (s.code && s.lang) parts.push("```" + mdFence[s.lang] + "\n" + s.code.trimEnd() + "\n```");
      parts.push(`<!--\n${s.notes}\n-->`);
      return parts.join("\n\n");
    })
    .join("\n\n---\n\n");
  return front + "\n" + body + "\n";
}
