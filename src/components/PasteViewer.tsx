'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { formatBytes, formatCountdown } from '@/lib/constants';
import { ExpiredNotice } from './ExpiredNotice';

function legacyCopyToClipboard(text: string): boolean {
  if (typeof document === 'undefined') {
    return false;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '0';
  textarea.style.width = '1px';
  textarea.style.height = '1px';
  textarea.style.padding = '0';
  textarea.style.border = 'none';
  textarea.style.outline = 'none';
  textarea.style.boxShadow = 'none';
  textarea.style.background = 'transparent';
  textarea.style.opacity = '0';

  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }

  return ok;
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    typeof navigator !== 'undefined' &&
    navigator.clipboard?.writeText
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return legacyCopyToClipboard(text);
    }
  }

  return legacyCopyToClipboard(text);
}

interface PasteViewerProps {
  id: string;
  content: string;
  createdAt: number;
  expiresAt: number;
  initialNow: number;
  isNewlyCreated?: boolean;
}

export function PasteViewer({
  id,
  content,
  expiresAt,
  initialNow,
  isNewlyCreated = false,
}: PasteViewerProps) {
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, expiresAt - initialNow)
  );
  const [shareUrl, setShareUrl] = useState(`/${id}`);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [wrapLines, setWrapLines] = useState(false);
  const linkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setShareUrl(`${window.location.origin}/${id}`);
  }, [id]);

  useEffect(() => {
    const update = () => {
      setRemainingMs(Math.max(0, expiresAt - Date.now()));
    };
    update();
    const timer = setInterval(update, 500);
    return () => {
      clearInterval(timer);
      if (linkTimerRef.current) clearTimeout(linkTimerRef.current);
      if (textTimerRef.current) clearTimeout(textTimerRef.current);
    };
  }, [expiresAt]);

  const byteLength = useMemo(
    () => new TextEncoder().encode(content).length,
    [content]
  );
  const lineCount = useMemo(() => content.split('\n').length, [content]);

  if (remainingMs <= 0) {
    return <ExpiredNotice />;
  }

  const isExpiringSoon = remainingMs < 60_000;

  async function copyLink() {
    const urlToCopy =
      typeof window !== 'undefined' ? `${window.location.origin}/${id}` : shareUrl;
    const ok = await copyToClipboard(urlToCopy);
    if (!ok) {
      setCopyError(`Unable to access clipboard. Copy this link manually: ${urlToCopy}`);
      return;
    }
    setCopyError(null);
    setCopiedLink(true);
    if (linkTimerRef.current) clearTimeout(linkTimerRef.current);
    linkTimerRef.current = setTimeout(() => setCopiedLink(false), 1800);
  }

  async function copyContent() {
    const ok = await copyToClipboard(content);
    if (!ok) {
      setCopyError('Unable to access clipboard. Please select the text and copy manually.');
      return;
    }
    setCopyError(null);
    setCopiedText(true);
    if (textTimerRef.current) clearTimeout(textTimerRef.current);
    textTimerRef.current = setTimeout(() => setCopiedText(false), 1800);
  }

  return (
    <div className="space-y-4">
      {isNewlyCreated && (
        <div className="flex flex-col gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200 sm:flex-row sm:items-center sm:justify-between">
          <span>Paste published. Anyone with this link can view it until it expires:</span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onClick={(e) => e.currentTarget.select()}
              aria-label="Shareable paste link"
              className="mono w-full sm:w-64 rounded border border-emerald-300 bg-white/80 px-2 py-1 text-xs text-emerald-950 outline-none dark:border-emerald-800 dark:bg-black/30 dark:text-emerald-100"
            />
            <button
              type="button"
              onClick={copyLink}
              className="shrink-0 rounded bg-emerald-700 px-2.5 py-1 font-medium text-white hover:opacity-90 cursor-pointer"
            >
              {copiedLink ? 'Copied!' : 'Copy link'}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium tabular-nums ${
              isExpiringSoon
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                : 'bg-[var(--surface-muted)] text-[var(--text)]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isExpiringSoon ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            Expires in {formatCountdown(remainingMs)}
          </span>

          <span className="text-[var(--text-muted)]">
            {lineCount} {lineCount === 1 ? 'line' : 'lines'} &middot;{' '}
            {formatBytes(byteLength)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setWrapLines((v) => !v)}
            className="rounded-md border border-[var(--border)] px-2.5 py-1 font-medium hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            {wrapLines ? 'No wrap' : 'Wrap'}
          </button>
          <button
            type="button"
            onClick={copyContent}
            className="rounded-md border border-[var(--border)] px-2.5 py-1 font-medium hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            {copiedText ? 'Copied text' : 'Copy text'}
          </button>
          <button
            type="button"
            onClick={copyLink}
            className="rounded-md border border-[var(--border)] px-2.5 py-1 font-medium hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            {copiedLink ? 'Copied link' : 'Copy link'}
          </button>
          <Link
            href="/"
            className="rounded-md bg-[var(--accent)] px-2.5 py-1 font-medium text-[var(--accent-text)] hover:opacity-90"
          >
            New paste
          </Link>
        </div>
      </div>

      {copyError && (
        <div
          role="alert"
          className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300 break-all"
        >
          {copyError}
        </div>
      )}

      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <pre
          className={`p-4 text-sm leading-relaxed ${
            wrapLines ? 'whitespace-pre-wrap break-words' : 'overflow-x-auto'
          }`}
        >
          <code>{content}</code>
        </pre>
      </div>
    </div>
  );
}
