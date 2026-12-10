import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PasteViewer } from '@/components/PasteViewer';
import { getPaste } from '@/lib/paste';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shared Paste — paste',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function PastePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const paste = await getPaste(id);

  if (!paste) {
    notFound();
  }

  return (
    <PasteViewer
      key={paste.id}
      id={paste.id}
      content={paste.content}
      createdAt={paste.createdAt}
      expiresAt={paste.expiresAt}
      initialNow={Date.now()}
      isNewlyCreated={query.created === '1'}
    />
  );
}
