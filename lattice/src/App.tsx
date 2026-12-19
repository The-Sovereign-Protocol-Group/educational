import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, ClipboardCheck, Cloud, CloudOff, Code2, Library, Map as MapIcon, Settings as SettingsIcon, Hexagon } from "lucide-react";
import type { Lang } from "@/types";
import { LANGS } from "@/types";
import { CHALLENGE_BY_ID } from "@/curriculum/challenges";
import { TOKEN_CSS } from "@/editor/highlight";
import { StoreProvider, useStore } from "@/lib/store";
import { href, navigate, useRoute } from "@/lib/router";
import { ToastProvider } from "@/components/ui";
import { SkillMap } from "@/views/SkillMap";
import { Lesson } from "@/views/Lesson";
import { Playground } from "@/views/Playground";
import { Assessment } from "@/views/Assessment";
import { Library as LibraryView } from "@/views/Library";
import { ShareView } from "@/views/Share";
import { SettingsDialog } from "@/views/Settings";

function Shell() {
  const route = useRoute();
  const store = useStore();
  const [settings, setSettings] = useState(false);
  const section = route.path[0] ?? "map";

  const nav = [
    { id: "map", label: "Skill Map", to: "/map", icon: MapIcon },
    { id: "lesson", label: "Lessons", to: `/lesson/${store.p.lastLesson}`, icon: BookOpen },
    { id: "play", label: "Playground", to: `/play/fizz-buzz?lang=${store.p.lastLang}`, icon: Code2 },
    { id: "assess", label: "Assess", to: "/assess", icon: ClipboardCheck },
    { id: "library", label: "Library", to: "/library", icon: Library },
  ];

  let view;
  switch (section) {
    case "lesson":
      view = <Lesson id={route.path[1] ?? store.p.lastLesson} />;
      break;
    case "play": {
      const cid = CHALLENGE_BY_ID[route.path[1] ?? ""] ? route.path[1] : "fizz-buzz";
      const q = route.query.get("lang") as Lang | null;
      const lang: Lang = q && LANGS.includes(q) ? q : store.p.lastLang;
      view = <Playground challengeId={cid} lang={lang} onChallenge={(id) => navigate(`/play/${id}?lang=${lang}`)} onLang={(l) => navigate(`/play/${cid}?lang=${l}`)} />;
      break;
    }
    case "assess":
      view = <Assessment />;
      break;
    case "library":
      view = <LibraryView />;
      break;
    case "share":
      view = <ShareView token={route.path[1] ?? ""} />;
      break;
    default:
      view = <SkillMap />;
  }
  const viewKey = section === "lesson" ? route.path.slice(0, 2).join("/") : section;
  const fullBleed = section === "play" || section === "assess";

  return (
    <div className="flex h-full flex-col bg-ink-950">
      <style>{TOKEN_CSS}</style>
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }} className="sr-only z-50 rounded bg-ink-50 px-3 py-1.5 text-ink-950 focus:not-sr-only focus:absolute focus:left-3 focus:top-3">Skip to content</a>
      <header className="flex shrink-0 items-center gap-2 border-b border-ink-700 bg-ink-900/95 px-3 py-2 backdrop-blur sm:px-4">
        <a href={href("/map")} className="mr-2 flex items-center gap-2 rounded-lg pr-2" aria-label="Lattice Academy home">
          <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-indigo-400 to-sky-300 text-ink-950"><Hexagon className="size-4" strokeWidth={2.5} /></span>
          <span className="hidden text-[15px] font-bold tracking-tight text-ink-50 sm:block">Lattice <span className="font-medium text-ink-300">Academy</span></span>
        </a>
        <nav aria-label="Primary" className="hidden items-center gap-0.5 md:flex">
          {nav.map((n) => {
            const active = section === n.id;
            return (
              <a key={n.id} href={href(n.to)} aria-current={active ? "page" : undefined} className={"relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors " + (active ? "text-ink-50" : "text-ink-300 hover:text-ink-50")}>
                {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-lg bg-ink-700" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <n.icon className="relative size-4" />
                <span className="relative">{n.label}</span>
              </a>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-ink-600 px-2.5 py-1 text-[11px] text-ink-200 lg:flex">
            <span className="size-1.5 rounded-full bg-emerald-400" />100% free · no account
          </span>
          <button onClick={() => setSettings(true)} className="flex items-center gap-1.5 rounded-lg border border-ink-600 bg-ink-800 px-2.5 py-1.5 text-[12px] font-semibold text-ink-100 hover:border-ink-400" aria-label="Open settings and data">
            {store.sync.status === "synced" ? <Cloud className="size-3.5 text-emerald-400" /> : store.sync.status === "error" ? <CloudOff className="size-3.5 text-amber-300" /> : <SettingsIcon className="size-3.5" />}
            <span className="hidden sm:inline">{store.sync.status === "synced" ? "Synced" : store.sync.status === "syncing" ? "Syncing…" : "Local"}</span>
          </button>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="min-h-0 flex-1 outline-none">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={viewKey} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ type: "spring", stiffness: 420, damping: 38, mass: 0.7 }} className={"h-full " + (fullBleed ? "" : "")}>
            {view}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav aria-label="Primary mobile" className="grid shrink-0 grid-cols-5 border-t border-ink-700 bg-ink-900 md:hidden">
        {nav.map((n) => {
          const active = section === n.id;
          return (
            <a key={n.id} href={href(n.to)} aria-current={active ? "page" : undefined} className={"flex flex-col items-center gap-0.5 py-2 text-[10.5px] font-semibold " + (active ? "text-indigo-300" : "text-ink-300")}>
              <n.icon className="size-[18px]" />
              {n.label}
            </a>
          );
        })}
      </nav>
      <SettingsDialog open={settings} onClose={() => setSettings(false)} />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </StoreProvider>
  );
}
