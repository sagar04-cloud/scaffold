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
        <header className="border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
            <Link
              href="/"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight hover:opacity-80"
            >
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              <span>paste</span>
            </Link>
            <span className="text-xs text-[var(--text-muted)]">
              anonymous &middot; auto-expiring
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
