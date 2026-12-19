"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid min-h-full place-items-center px-6 py-16">
      <div role="alert" className="max-w-md rounded-xl border border-rose-400/30 bg-rose-400/[0.06] p-6 text-center">
        <p className="font-mono text-sm text-rose-300">Something broke</p>
        <p className="mt-2 text-sm text-ink-200">{error.message || "An unexpected error occurred."}</p>
        <p className="mt-1 text-xs text-ink-400">Your progress is stored on this device and is safe.</p>
        <button onClick={reset} className="mt-4 h-9 rounded-md bg-accent px-4 text-sm font-semibold text-ink-950">
          Try again
        </button>
      </div>
    </div>
  );
}
