import { useState } from "react";
import { BookOpen, Download, Eye, FileText, Library as LibraryIcon, Package, Presentation, Sigma, Table2 } from "lucide-react";
import type { Lang, Tier } from "@/types";
import { LANGS, LANG_META, TIERS, TIER_META } from "@/types";
import { MODULES, moduleFor } from "@/curriculum/modules";
import { CHALLENGES } from "@/curriculum/challenges";
import { exporters } from "@/exporters/actions";
import { LangBadge, btn, useToast } from "@/components/ui";
import { href } from "@/lib/router";

function Row({ title, sub, lang, onHtml, onPreview, onMd }: { title: string; sub: string; lang: Lang; onHtml: () => void; onPreview: () => void; onMd: () => void }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
      <LangBadge lang={lang} />
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate text-[14px] font-semibold text-ink-50">{title}</p>
        <p className="truncate text-[12px] text-ink-300">{sub}</p>
      </div>
      <div className="flex gap-1.5">
        <button onClick={onHtml} className={btn.base + " " + btn.ghost} title="Self-contained HTML deck with keyboard navigation, speaker notes and print-to-PDF stylesheet"><Presentation className="size-3.5" />HTML</button>
        <button onClick={onPreview} className={btn.base + " " + btn.ghost} aria-label={`Preview ${title}`}><Eye className="size-3.5" /></button>
        <button onClick={onMd} className={btn.base + " " + btn.ghost} title="Marp / Slidev compatible Markdown"><FileText className="size-3.5" />.md</button>
      </div>
    </li>
  );
}

export function Library() {
  const toast = useToast();
  const [examLang, setExamLang] = useState<Lang | "all">("all");
  const [bundleLangs, setBundleLangs] = useState<Lang[]>(["js", "ts", "py", "rs"]);
  const [bundleTiers, setBundleTiers] = useState<Tier[]>(["basic", "intermediate", "advanced"]);

  const examMods = examLang === "all" ? MODULES : MODULES.filter((m) => m.lang === examLang);
  const examTitle = examLang === "all" ? "Lattice full-curriculum exam prep" : `${LANG_META[examLang].label} exam prep`;
  const bundleChallenges = CHALLENGES.filter((c) => bundleTiers.includes(c.tier));
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <div className="h-full overflow-auto">
      <div className="grid-bg border-b border-ink-700">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <p className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-300"><LibraryIcon className="size-3.5" />Slides & tools library</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-50">Take the academy offline.</h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-200">Everything here is generated in your browser the moment you click — no server, no account, no watermark. Slide decks are single HTML files; companion tools run offline forever.</p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
        <section aria-labelledby="decks">
          <h2 id="decks" className="text-lg font-bold text-ink-50">Lecture slide decks</h2>
          <p className="text-[13px] text-ink-300">Arrow-key navigation · <kbd className="kbd">N</kbd> speaker notes · <kbd className="kbd">F</kbd> fullscreen · Print → PDF stylesheet. Markdown exports open directly in Marp and Slidev.</p>
          <div className="mt-4 space-y-4">
            {LANGS.map((l) => {
              const mods = MODULES.filter((m) => m.lang === l);
              return (
                <div key={l} className="overflow-hidden rounded-xl border border-ink-600 bg-ink-850">
                  <ul className="divide-y divide-ink-700">
                    <Row lang={l} title={`${LANG_META[l].label} — complete track`} sub={`${mods.length} modules · ${mods.reduce((n, m) => n + m.minutes, 0)} min · Basic → Advanced in one deck`} onHtml={() => toast(`Downloaded ${exporters.deckHtml(mods, `${LANG_META[l].label} complete track`)}-slide track deck.`)} onPreview={() => exporters.deckPreview(mods, `${LANG_META[l].label} complete track`)} onMd={() => toast(`Downloaded ${exporters.deckMd(mods, `${LANG_META[l].label} complete track`)}-slide Markdown deck.`)} />
                    {mods.map((m) => (
                      <Row key={m.id} lang={l} title={m.title} sub={`${TIER_META[m.tier].label} · ${m.minutes} min · ${m.sections.length} concept slides + lab`} onHtml={() => toast(`Downloaded ${exporters.deckHtml([m])}-slide deck.`)} onPreview={() => exporters.deckPreview([m])} onMd={() => toast(`Downloaded ${exporters.deckMd([m])}-slide Markdown deck.`)} />
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="tools">
          <h2 id="tools" className="text-lg font-bold text-ink-50">Companion tools & cheat sheets</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-ink-600 bg-ink-850 p-4">
              <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink-50"><Sigma className="size-4 text-amber-300" />Big-O complexity sheet</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-300">Interactive growth calculator (slide n, see operations and wall-clock time), data-structure and algorithm complexity tables.</p>
              <div className="mt-3 flex gap-2">
                <button className={btn.base + " " + btn.primary} onClick={() => { exporters.bigOHtml(); toast("Downloaded the interactive Big-O sheet."); }}><Download className="size-3.5" />Interactive .html</button>
                <button className={btn.base + " " + btn.ghost} onClick={() => { exporters.bigOMd(); toast("Downloaded the Big-O sheet (Markdown)."); }}>.md</button>
              </div>
            </div>
            <div className="rounded-xl border border-ink-600 bg-ink-850 p-4">
              <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink-50"><Table2 className="size-4 text-sky-300" />JS · TS · PY · RS translation card</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-300">Eight core concepts side-by-side — records, functions, maps, errors, generics — filterable and print-ready.</p>
              <div className="mt-3 flex gap-2">
                <button className={btn.base + " " + btn.primary} onClick={() => { exporters.cardHtml(); toast("Downloaded the translation card."); }}><Download className="size-3.5" />Printable .html</button>
                <button className={btn.base + " " + btn.ghost} onClick={() => { exporters.cardMd(); toast("Downloaded the translation card (Markdown)."); }}>.md</button>
              </div>
            </div>

            <div className="rounded-xl border border-ink-600 bg-ink-850 p-4">
              <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink-50"><BookOpen className="size-4 text-emerald-300" />Exam-prep summary sheet</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-300">Outcomes, pitfalls, worked code, self-test questions with collapsible answers and complexity targets.</p>
              <label className="mt-3 flex items-center gap-2 text-[13px] text-ink-200">Scope
                <select value={examLang} onChange={(e) => setExamLang(e.target.value as Lang | "all")} className="rounded-lg border border-ink-600 bg-ink-800 px-2 py-1 text-ink-50">
                  <option value="all">All 12 modules</option>
                  {LANGS.map((l) => <option key={l} value={l}>{LANG_META[l].label} (3 modules)</option>)}
                </select>
              </label>
              <div className="mt-3 flex gap-2">
                <button className={btn.base + " " + btn.primary} onClick={() => { exporters.examHtml(examMods, examTitle); toast("Downloaded the exam-prep sheet."); }}><Download className="size-3.5" />Printable .html</button>
                <button className={btn.base + " " + btn.ghost} onClick={() => { exporters.examMd(examMods, examTitle); toast("Downloaded the exam-prep sheet (Markdown)."); }}>.md</button>
              </div>
            </div>

            <div className="rounded-xl border border-ink-600 bg-ink-850 p-4">
              <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink-50"><Package className="size-4 text-rose-300" />Starter project bundle (.zip)</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-300">Real projects (npm, Python unittest, Cargo) with starter files and every visible <i>and</i> hidden test from the bank.</p>
              <fieldset className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-ink-200"><legend className="sr-only">Languages</legend>
                {LANGS.map((l) => <label key={l} className="flex items-center gap-1.5"><input type="checkbox" checked={bundleLangs.includes(l)} onChange={() => setBundleLangs((x) => toggle(x, l))} className="accent-indigo-400" />{LANG_META[l].short}</label>)}
              </fieldset>
              <fieldset className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-ink-200"><legend className="sr-only">Tiers</legend>
                {TIERS.map((t) => <label key={t} className="flex items-center gap-1.5"><input type="checkbox" checked={bundleTiers.includes(t)} onChange={() => setBundleTiers((x) => toggle(x, t))} className="accent-indigo-400" />{TIER_META[t].label}</label>)}
              </fieldset>
              <button disabled={!bundleLangs.length || !bundleChallenges.length} className={btn.base + " " + btn.primary + " mt-3"} onClick={() => { exporters.bundle(LANGS.filter((l) => bundleLangs.includes(l)), bundleChallenges); toast(`Downloaded a bundle: ${bundleLangs.length} language(s) × ${bundleChallenges.length} challenges.`); }}><Download className="size-3.5" />Download .zip</button>
            </div>
          </div>
        </section>

        <p className="text-[13px] text-ink-400">Want a deck for one lesson only? Every lesson page has the same export buttons. <a className="text-indigo-300 hover:underline" href={href("/map")}>Browse the skill map →</a> {moduleFor("js", "basic").title}</p>
      </div>
    </div>
  );
}
