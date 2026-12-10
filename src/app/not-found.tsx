import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-sm sm:p-10">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-muted)] text-xs font-semibold text-[var(--text-muted)]">
        404
      </div>
      <h1 className="mt-4 text-lg font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
        The link may be invalid or the snippet may have already expired.
      </p>
      <div className="mt-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--accent-text)] shadow-xs transition-colors hover:bg-[var(--accent-hover)]"
        >
          Create a new paste
        </Link>
      </div>
    </div>
  );
}
