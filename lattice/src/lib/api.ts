/** Thin client for the optional Cloudflare Worker backend. Every call can fail — callers fall back to local storage. */
export class ApiError extends Error {
  constructor(message: string, public status = 0) {
    super(message);
  }
}

export async function api<T>(base: string, path: string, init?: RequestInit, timeoutMs = 5000): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(base.replace(/\/$/, "") + path, {
      ...init,
      headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
      signal: ctl.signal,
    });
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("application/json")) throw new ApiError("Backend not available (non-JSON response)", res.status);
    const data = (await res.json()) as T & { error?: string };
    if (!res.ok) throw new ApiError(data.error ?? `HTTP ${res.status}`, res.status);
    return data;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError((e as Error).name === "AbortError" ? "Backend timed out" : "Backend unreachable");
  } finally {
    clearTimeout(timer);
  }
}

export interface SharePayload {
  challengeId: string;
  lang: string;
  code: string;
  score?: number;
}

/** URL-safe base64 of a share payload — a fully offline fallback for share links. */
export function encodeShare(p: SharePayload): string {
  const bytes = new TextEncoder().encode(JSON.stringify(p));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeShare(s: string): SharePayload | null {
  try {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const p = JSON.parse(new TextDecoder().decode(bytes)) as SharePayload;
    return p && typeof p.code === "string" && typeof p.challengeId === "string" ? p : null;
  } catch {
    return null;
  }
}
