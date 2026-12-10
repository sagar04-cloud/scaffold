import Link from 'next/link';

export function ExpiredNotice() {
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-sm sm:p-10">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      </div>

      <p className="mt-4 text-[11px] font-semibold uppercase tracking-widest text-[var(--text-subtle)]">
        Snippet Unavailable
      </p>
      <h1 className="mt-1.5 text-lg font-semibold tracking-tight">
        This paste has expired or does not exist
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
        Content is permanently removed once its expiration timer reaches zero.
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
