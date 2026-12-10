import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
        404
      </p>
      <h1 className="mt-2 text-lg font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-[var(--text-muted)]">
        The link may be invalid or the paste may have expired.
      </p>
      <div className="mt-6">
        <Link
          href="/"
          className="inline-flex items-center rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-text)] transition-opacity hover:opacity-90"
        >
          Create a new paste
        </Link>
      </div>
    </div>
  );
}
