import type { WorkerMessage, WorkerRequest } from "@/types";
import { runJsTests, stripExports } from "../exec";

const ctx = self as unknown as { postMessage(m: WorkerMessage): void; onmessage: ((e: MessageEvent) => void) | null };
const post = (m: WorkerMessage) => ctx.postMessage(m);

ctx.onmessage = (e: MessageEvent<{ type: "run"; payload: WorkerRequest }>) => {
  if (e.data.type !== "run") return;
  const req = e.data.payload;
  runJsTests(stripExports(req.code), req, post, { mapLines: true }).catch((err: unknown) =>
    post({ type: "fatal", message: String((err as Error)?.message ?? err) }),
  );
};
