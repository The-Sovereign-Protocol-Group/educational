import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-full place-items-center px-6 py-16">
      <div className="max-w-md text-center">
        <p className="tnum font-mono text-sm text-rose-300">404</p>
        <h1 className="mt-2 text-xl font-semibold text-ink-50">That page doesn&apos;t exist</h1>
        <p className="mt-2 text-sm text-ink-300">Check the address, or head back to the skill map.</p>
        <Link href="/" className="mt-5 inline-flex h-9 items-center rounded-md bg-accent px-4 text-sm font-semibold text-ink-950">
          Back to the skill map
        </Link>
      </div>
    </div>
  );
}
