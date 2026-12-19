import { useEffect, useState } from "react";
import { ArrowRight, Link2Off } from "lucide-react";
import type { Lang } from "@/types";
import { LANG_META } from "@/types";
import { CHALLENGE_BY_ID } from "@/curriculum/challenges";
import { api, decodeShare, type SharePayload } from "@/lib/api";
import { attemptKey, useStore } from "@/lib/store";
import { navigate } from "@/lib/router";
import { CodeBlock, EmptyState, LangBadge, Spinner, btn, useToast } from "@/components/ui";

export function ShareView({ token }: { token: string }) {
  const store = useStore();
  const toast = useToast();
  const [state, setState] = useState<{ status: "loading" } | { status: "error"; message: string } | { status: "ok"; payload: SharePayload }>({ status: "loading" });

  useEffect(() => {
    let alive = true;
    (async () => {
      if (token.startsWith("d-")) {
        try {
          const r = await api<{ solution: SharePayload }>(store.p.settings.apiBase, `/api/share/${token}`);
          if (alive) setState({ status: "ok", payload: r.solution });
        } catch (e) {
          if (alive) setState({ status: "error", message: `${(e as Error).message}. Public links stored in D1 need the Worker backend.` });
        }
      } else {
        const p = decodeShare(token);
        if (alive) setState(p ? { status: "ok", payload: p } : { status: "error", message: "This link is malformed or was truncated." });
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (state.status === "loading") return <div className="grid h-full place-items-center text-ink-300"><span className="flex items-center gap-2"><Spinner />Loading shared solution…</span></div>;
  if (state.status === "error") return <EmptyState icon={<Link2Off className="size-5" />} title="Could not open this solution" action={<a className={btn.base + " " + btn.primary} href="#/play/fizz-buzz">Open the playground</a>}>{state.message}</EmptyState>;

  const { payload } = state;
  const c = CHALLENGE_BY_ID[payload.challengeId];
  const lang = (payload.lang in LANG_META ? payload.lang : "js") as Lang;
  if (!c) return <EmptyState icon={<Link2Off className="size-5" />} title="Unknown challenge">This solution refers to a challenge that is not in this version of the academy.</EmptyState>;

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-8">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-300">Shared solution</p>
        <h1 className="text-2xl font-bold tracking-tight text-ink-50">{c.title}</h1>
        <p className="flex items-center gap-2 text-[13px] text-ink-300"><LangBadge lang={lang} long />{payload.score !== undefined && <span className="font-mono tabular-nums">best score {payload.score}</span>}</p>
        <CodeBlock code={payload.code} lang={lang} title="shared code" />
        <button
          className={btn.base + " " + btn.primary}
          onClick={() => {
            store.setDraft(attemptKey(c.id, lang), payload.code);
            toast("Loaded into your playground as a draft.");
            navigate(`/play/${c.id}?lang=${lang}`);
          }}
        >
          Fork into my playground <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
