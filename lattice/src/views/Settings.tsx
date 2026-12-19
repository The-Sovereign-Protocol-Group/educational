import { useEffect, useRef, useState } from "react";
import { Cloud, CloudOff, Download, HardDrive, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { api } from "@/lib/api";
import { DEFAULT_SETTINGS, useStore } from "@/lib/store";
import { downloadText } from "@/lib/download";
import { btn, Spinner, useToast } from "@/components/ui";

const field = "w-full rounded-lg border border-ink-600 bg-ink-800 px-2.5 py-1.5 font-mono text-[13px] text-ink-50 placeholder:text-ink-500";

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const store = useStore();
  const toast = useToast();
  const ref = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [health, setHealth] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const s = store.p.settings;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  async function check() {
    setBusy(true);
    try {
      const r = await api<{ ok: boolean; d1: boolean; version: string }>(s.apiBase, "/api/health");
      setHealth(`Backend online · D1 ${r.d1 ? "bound" : "not bound"} · v${r.version}`);
    } catch (e) {
      setHealth(`${(e as Error).message}. Everything still works locally.`);
    }
    setBusy(false);
  }

  const sync = store.sync;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-labelledby="settings-title" className="m-auto w-[min(640px,94vw)] rounded-2xl border border-ink-500 bg-ink-850 p-0 text-ink-100 shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-ink-700 px-5 py-3.5">
        <h2 id="settings-title" className="text-base font-bold text-ink-50">Settings & data</h2>
        <button onClick={onClose} aria-label="Close settings" className={btn.base + " " + btn.quiet + " !px-1.5"}><X className="size-4" /></button>
      </div>
      <div className="max-h-[72vh] space-y-6 overflow-auto px-5 py-4">
        <section>
          <h3 className="text-[12px] font-bold uppercase tracking-[0.12em] text-ink-300">Execution engine</h3>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <label className="text-[12px] text-ink-300">JS/TS timeout (ms) · Python ×3
              <input type="number" min={500} max={20000} step={100} className={field} value={s.runMs} onChange={(e) => store.setSettings({ runMs: Math.min(20000, Math.max(500, Number(e.target.value) || DEFAULT_SETTINGS.runMs)) })} />
            </label>
            <label className="text-[12px] text-ink-300">WASM / compiler cold-start timeout (ms)
              <input type="number" min={10000} max={300000} step={5000} className={field} value={s.coldMs} onChange={(e) => store.setSettings({ coldMs: Math.min(300000, Math.max(10000, Number(e.target.value) || DEFAULT_SETTINGS.coldMs)) })} />
            </label>
            <label className="text-[12px] text-ink-300 sm:col-span-2">Rust execute endpoint (Playground-compatible)
              <input className={field} value={s.rustEndpoint} onChange={(e) => store.setSettings({ rustEndpoint: e.target.value })} placeholder="/api/rust/execute" />
            </label>
            <label className="flex items-center gap-2 text-[13px] text-ink-100 sm:col-span-2"><input type="checkbox" className="accent-indigo-400" checked={s.rustDirect} onChange={(e) => store.setSettings({ rustDirect: e.target.checked })} />If the Worker proxy is missing, call play.rust-lang.org directly from the browser</label>
          </div>
        </section>

        <section>
          <h3 className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.12em] text-ink-300">{sync.status === "synced" ? <Cloud className="size-3.5 text-emerald-400" /> : <HardDrive className="size-3.5" />}Optional progress sync (Cloudflare D1)</h3>
          <p className="mt-1 text-[13px] text-ink-300">No account. Progress is always saved in this browser. Add a sync code to mirror it to D1 and restore it on another device.</p>
          <label className="mt-2 block text-[12px] text-ink-300">Backend base URL (blank = same origin)
            <input className={field} value={s.apiBase} onChange={(e) => store.setSettings({ apiBase: e.target.value })} placeholder="https://lattice.example.workers.dev" />
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button onClick={() => void check()} className={btn.base + " " + btn.ghost}>{busy ? <Spinner /> : <RefreshCw className="size-3.5" />}Test connection</button>
            {health && <span className="text-[12px] text-ink-200">{health}</span>}
          </div>
          {store.p.syncId ? (
            <div className="mt-3 rounded-xl border border-ink-600 bg-ink-900 p-3">
              <p className="text-[12px] text-ink-300">Your sync code</p>
              <p className="font-mono text-xl font-bold tracking-widest text-ink-50 tabular-nums">{store.p.syncId}</p>
              <p className={"mt-1 text-[12px] " + (sync.status === "error" ? "text-rose-300" : sync.status === "synced" ? "text-emerald-300" : "text-ink-300")}>{sync.status === "synced" && <Cloud className="mr-1 inline size-3" />}{sync.status === "error" && <CloudOff className="mr-1 inline size-3" />}{sync.message}{sync.lastAt ? ` · ${new Date(sync.lastAt).toLocaleTimeString()}` : ""}</p>
              <div className="mt-2 flex gap-2">
                <button onClick={() => void store.syncNow()} className={btn.base + " " + btn.primary} disabled={sync.status === "syncing"}>{sync.status === "syncing" ? <Spinner /> : <RefreshCw className="size-3.5" />}Sync now</button>
                <button onClick={store.leaveSync} className={btn.base + " " + btn.ghost}>Stop syncing</button>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <button onClick={() => void store.enableSync().then(() => toast("Sync code created."))} className={btn.base + " " + btn.primary}><Cloud className="size-3.5" />Create sync code</button>
              <div className="flex items-end gap-2">
                <label className="text-[12px] text-ink-300">…or join with a code<input className={field + " w-44 uppercase"} value={code} onChange={(e) => setCode(e.target.value)} placeholder="LT-XXXXXX" /></label>
                <button disabled={code.trim().length < 6} onClick={() => void store.joinSync(code).then(() => toast("Joined sync code."))} className={btn.base + " " + btn.ghost}>Join</button>
              </div>
            </div>
          )}
        </section>

        <section>
          <h3 className="text-[12px] font-bold uppercase tracking-[0.12em] text-ink-300">Your data</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={() => { downloadText("lattice-progress.json", store.exportJson(), "application/json"); toast("Exported progress.json"); }} className={btn.base + " " + btn.ghost}><Download className="size-3.5" />Export progress</button>
            <button onClick={() => file.current?.click()} className={btn.base + " " + btn.ghost}><Upload className="size-3.5" />Import progress</button>
            <input ref={file} type="file" accept="application/json,.json" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const r = store.importJson(await f.text()); toast(r.message, r.ok ? "ok" : "err"); e.target.value = ""; }} />
            <button onClick={() => { if (!confirmReset) { setConfirmReset(true); setTimeout(() => setConfirmReset(false), 3000); return; } store.resetAll(); setConfirmReset(false); toast("All local data erased."); }} className={btn.base + " " + (confirmReset ? "bg-rose-400 text-rose-950" : btn.ghost)}><Trash2 className="size-3.5" />{confirmReset ? "Click again to erase" : "Erase local data"}</button>
          </div>
          <p className="mt-2 text-[12px] text-ink-400">{store.p.history.length} submissions · {Object.keys(store.p.drafts).length} saved drafts · {store.p.assessments.length} assessments stored locally.</p>
        </section>
      </div>
    </dialog>
  );
}
