import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'paste — anonymous expiring snippets',
  description:
    'Share text or code anonymously with a link that automatically expires.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
            <Link
              href="/"
              className="group flex items-center gap-2.5 text-sm font-semibold tracking-tight transition-opacity hover:opacity-85"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text)] shadow-2xs transition-colors group-hover:border-[var(--border-strong)]">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="9" y1="15" x2="15" y2="15" />
                </svg>
              </span>
              <span className="text-[15px] font-semibold tracking-tight">paste</span>
            </Link>

            <div className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>Anonymous &middot; Auto-expiring</span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>

        <footer className="border-t border-[var(--border)]/70 py-5">
          <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-2 px-4 text-xs text-[var(--text-subtle)] sm:flex-row sm:px-6">
            <span>No accounts &middot; Plain-text safe rendering</span>
            <span>All snippets auto-delete when their timer reaches zero</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
