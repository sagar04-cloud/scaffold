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
  createdAt,
  expiresAt,
  initialNow,
  isNewlyCreated = false,
}: PasteViewerProps) {
  // Anchor countdown to server-measured remaining ms so client clock skew cannot break expiry
  const initialRemainingRef = useRef(Math.max(0, expiresAt - initialNow));
  const mountedAtRef = useRef<number | null>(null);

  const [remainingMs, setRemainingMs] = useState(initialRemainingRef.current);
  const [shareUrl, setShareUrl] = useState(`/${id}`);
  const [createdLabel, setCreatedLabel] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [wrapLines, setWrapLines] = useState(false);
  const linkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setShareUrl(`${window.location.origin}/${id}`);
    setCreatedLabel(
      new Date(createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    );
  }, [id, createdAt]);

  useEffect(() => {
    mountedAtRef.current = Date.now();

    const update = () => {
      const mountedAt = mountedAtRef.current ?? Date.now();
      const elapsed = Math.max(0, Date.now() - mountedAt);
      setRemainingMs(Math.max(0, initialRemainingRef.current - elapsed));
    };

    update();
    const timer = setInterval(update, 500);
    document.addEventListener('visibilitychange', update);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
      if (linkTimerRef.current) clearTimeout(linkTimerRef.current);
      if (textTimerRef.current) clearTimeout(textTimerRef.current);
    };
  }, []);

  const byteLength = useMemo(
    () => new TextEncoder().encode(content).length,
    [content]
  );
  const lineCount = useMemo(() => content.split('\n').length, [content]);

  if (remainingMs <= 0) {
    return <ExpiredNotice />;
  }

  const totalDurationMs = Math.max(1, expiresAt - createdAt);
  const lifePercent = Math.max(
    0,
    Math.min(100, (remainingMs / totalDurationMs) * 100)
  );
  const isCritical = remainingMs < 60_000;
  const isWarning = !isCritical && remainingMs < 5 * 60_000;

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

  function downloadPaste() {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {isNewlyCreated && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-300/80 bg-emerald-50/90 px-4 py-3 text-xs text-emerald-950 shadow-2xs dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-100 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
            <span className="font-medium">
              Snippet published. Share this link before it expires:
            </span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onClick={(e) => e.currentTarget.select()}
              aria-label="Shareable paste link"
              className="mono w-full rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs text-emerald-950 outline-none focus:border-emerald-500 dark:border-emerald-800 dark:bg-black/35 dark:text-emerald-100 sm:w-64"
            />
            <button
              type="button"
              onClick={copyLink}
              className="shrink-0 rounded-lg bg-emerald-700 px-3 py-1.5 font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
            >
              {copiedLink ? 'Copied!' : 'Copy link'}
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 font-medium tabular-nums ${
                isCritical
                  ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                  : isWarning
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'bg-[var(--surface-muted)] text-[var(--text)]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isCritical
                    ? 'animate-pulse bg-red-500'
                    : isWarning
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                }`}
              />
              <span>Expires in {formatCountdown(remainingMs)}</span>
            </span>

            <span className="text-[var(--text-muted)] tabular-nums">
              {lineCount} {lineCount === 1 ? 'line' : 'lines'} &middot;{' '}
              {formatBytes(byteLength)}
              {createdLabel ? ` · Created ${createdLabel}` : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setWrapLines((v) => !v)}
              className={`rounded-lg border px-2.5 py-1.5 font-medium transition-colors cursor-pointer ${
                wrapLines
                  ? 'border-[var(--border-strong)] bg-[var(--surface-muted)] text-[var(--text)]'
                  : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
              }`}
            >
              {wrapLines ? 'No wrap' : 'Wrap'}
            </button>

            <button
              type="button"
              onClick={downloadPaste}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Download</span>
            </button>

            <button
              type="button"
              onClick={copyContent}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <span>{copiedText ? 'Copied text' : 'Copy text'}</span>
            </button>

            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
              <span>{copiedLink ? 'Copied link' : 'Copy link'}</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center rounded-lg bg-[var(--accent)] px-3 py-1.5 font-medium text-[var(--accent-text)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              New paste
            </Link>
          </div>
        </div>

        <div className="h-0.5 w-full bg-[var(--surface-muted)]">
          <div
            className={`h-full transition-all duration-500 ${
              isCritical
                ? 'bg-red-500'
                : isWarning
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
            }`}
            style={{ width: `${lifePercent}%` }}
          />
        </div>
      </div>

      {copyError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300 break-all"
        >
          {copyError}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <span className="mono font-medium text-[var(--text)]">{id}</span>
            <span className="text-[var(--text-subtle)]">&middot;</span>
            <span>Plain text</span>
          </div>

          <a
            href={`/api/paste/${id}?format=raw`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
          >
            Raw
          </a>
        </div>

        <div className={wrapLines ? '' : 'overflow-x-auto'}>
          <div className="flex min-w-full">
            {!wrapLines && (
              <div
                aria-hidden="true"
                className="mono select-none border-r border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-4 text-right text-[12px] leading-6 text-[var(--text-subtle)]"
              >
                {Array.from({ length: lineCount }, (_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
            )}

            <pre
              className={`flex-1 p-4 text-[13.5px] leading-6 ${
                wrapLines ? 'whitespace-pre-wrap break-words' : ''
              }`}
            >
              <code>{content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
