"use client";

import { motion } from "framer-motion";
import { BookOpen, Cloud, CloudOff, Code2, Gauge, HardDrive, Loader2, Map as MapIcon, RefreshCw } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { modules, nextModule } from "@/lib/curriculum";
import { useStore } from "@/lib/store";
import { retrySync, startSync, useSyncStatus } from "@/lib/sync";

function SyncChip() {
  const status = useSyncStatus();
  const map = {
    local: { icon: HardDrive, label: "Saved on this device", tone: "text-ink-300 border-ink-700" },
    syncing: { icon: Loader2, label: "Syncing…", tone: "text-accent border-accent/30" },
    synced: { icon: Cloud, label: "Synced", tone: "text-emerald-300 border-emerald-400/25" },
    offline: { icon: CloudOff, label: "Offline: saved locally", tone: "text-amber-300 border-amber-300/30" },
  } as const;
  const m = map[status];
  const Icon = m.icon;
  return (
    <button
      onClick={() => void retrySync()}
      title={status === "offline" ? "Click to retry sync" : "Progress is stored locally and synced to the server when available"}
      className={`inline-flex h-8 items-center gap-1.5 rounded-full border bg-ink-900 px-2.5 text-xs transition hover:bg-ink-800 ${m.tone}`}
    >
      <Icon className={`size-3.5 ${status === "syncing" ? "animate-spin" : ""}`} aria-hidden />
      <span className="hidden sm:inline">{m.label}</span>
      {status === "offline" && <RefreshCw className="size-3" aria-hidden />}
      <span className="sr-only">Sync status: {m.label}</span>
    </button>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const store = useStore();
  useEffect(() => startSync(), []);

  const next = nextModule(store.progress) ?? modules[0];
  const done = modules.filter((m) => store.progress[m.id]?.lessonCompleted && store.progress[m.id]?.challengeCompleted).length;
  const lessonId = pathname.startsWith("/lesson/") ? pathname.split("/")[2] : next.id;
  const playId = pathname.startsWith("/playground/") ? pathname.split("/")[2] : next.id;

  const nav = [
    { href: "/", label: "Skill Map", icon: MapIcon, active: pathname === "/" },
    { href: `/lesson/${lessonId}`, label: "Lesson", icon: BookOpen, active: pathname.startsWith("/lesson") },
    { href: `/playground/${playId}`, label: "Playground", icon: Code2, active: pathname.startsWith("/playground") },
    { href: "/assessment", label: "Skill Test", icon: Gauge, active: pathname.startsWith("/assessment") },
  ];

  return (
    <div className="flex h-dvh flex-col bg-ink-950">
      <a
        href="#main"
        className="sr-only z-50 rounded bg-accent px-3 py-2 text-sm font-semibold text-ink-950 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-ink-700 bg-ink-900/90 px-3 backdrop-blur sm:gap-5 sm:px-5">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Kiln home">
          <span className="grid size-7 place-items-center rounded-lg border border-ink-600 bg-ink-800 font-mono text-[13px] font-semibold text-accent">
            {"</>"}
          </span>
          <span className="hidden text-[15px] font-semibold tracking-tight text-ink-50 sm:inline">
            Kiln <span className="font-normal text-ink-400">academy</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-0.5">
          {nav.map((n) => (
            <Link
              key={n.label}
              href={n.href}
              aria-current={n.active ? "page" : undefined}
              className={`relative flex h-9 items-center gap-2 rounded-md px-2.5 text-[13px] font-medium transition-colors sm:px-3 ${
                n.active ? "text-ink-50" : "text-ink-400 hover:bg-ink-800 hover:text-ink-100"
              }`}
            >
              {n.active && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-md border border-ink-600 bg-ink-800"
                  transition={{ type: "spring", stiffness: 520, damping: 38 }}
                />
              )}
              <n.icon className="relative size-4" aria-hidden />
              <span className="relative hidden md:inline">{n.label}</span>
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <div className="tnum hidden items-center gap-2 text-xs text-ink-400 sm:flex" title="Modules fully completed (lesson + challenge)">
            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-ink-700">
              <motion.span
                className="block h-full rounded-full bg-accent"
                animate={{ width: `${(done / modules.length) * 100}%` }}
                transition={{ type: "spring", stiffness: 200, damping: 30 }}
              />
            </span>
            {done}/{modules.length}
          </div>
          <SyncChip />
        </div>
      </header>
      <main id="main" className="min-h-0 flex-1 overflow-auto" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
