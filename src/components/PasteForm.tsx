'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_TTL_SECONDS,
  MAX_PASTE_BYTES,
  MAX_TTL_SECONDS,
  MIN_TTL_SECONDS,
  TTL_PRESETS,
  formatBytes,
  formatDurationSummary,
} from '@/lib/constants';

type CustomUnit = 'minutes' | 'hours' | 'days';

const UNIT_SECONDS: Record<CustomUnit, number> = {
  minutes: 60,
  hours: 3600,
  days: 86400,
};

export function PasteForm() {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [content, setContent] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<number | 'custom'>(
    DEFAULT_TTL_SECONDS
  );
  const [customValue, setCustomValue] = useState('30');
  const [customUnit, setCustomUnit] = useState<CustomUnit>('minutes');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modKeyLabel, setModKeyLabel] = useState('Ctrl');

  useEffect(() => {
    if (
      typeof navigator !== 'undefined' &&
      /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent)
    ) {
      setModKeyLabel('⌘');
    }

    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setSubmitting(false);
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const byteLength = useMemo(
    () => new TextEncoder().encode(content).length,
    [content]
  );
  const lineCount = useMemo(
    () => (content.length === 0 ? 0 : content.split('\n').length),
    [content]
  );

  const usagePercent = Math.min(100, (byteLength / MAX_PASTE_BYTES) * 100);
  const isOversized = byteLength > MAX_PASTE_BYTES;
  const isNearLimit = !isOversized && byteLength > MAX_PASTE_BYTES * 0.9;
  const isEmpty = content.trim().length === 0;

  const resolvedTtlSeconds = useMemo(() => {
    if (selectedPreset !== 'custom') {
      return selectedPreset;
    }
    const numeric = Number(customValue);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return null;
    }
    return Math.round(numeric * UNIT_SECONDS[customUnit]);
  }, [selectedPreset, customValue, customUnit]);

  const isTtlInvalid =
    resolvedTtlSeconds === null ||
    resolvedTtlSeconds < MIN_TTL_SECONDS ||
    resolvedTtlSeconds > MAX_TTL_SECONDS;

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    if (submitting) return;

    if (isEmpty) {
      setError('Enter some text or code before publishing.');
      return;
    }
    if (isOversized) {
      setError(
        `Content is ${formatBytes(byteLength)}, which exceeds the 200.0 KB limit.`
      );
      return;
    }
    if (isTtlInvalid || resolvedTtlSeconds === null) {
      setError('Expiry duration must be between 1 minute and 30 days.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/paste', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          ttlSeconds: resolvedTtlSeconds,
        }),
      });

      const data = (await response.json()) as { id?: string; error?: string };

      if (!response.ok || !data.id) {
        setError(data.error || 'Failed to publish paste.');
        setSubmitting(false);
        return;
      }

      router.push(`/${data.id}?created=1`);
    } catch {
      setError('Network error while publishing. Please try again.');
      setSubmitting(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleSubmit();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${content.slice(0, start)}  ${content.slice(end)}`;
      setContent(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  }

  function handleClear() {
    setContent('');
    setError(null);
    textareaRef.current?.focus();
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          Share a snippet
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Paste text or code, choose an expiration time, and share a temporary link.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm transition-all focus-within:border-[var(--border-strong)] focus-within:ring-4 focus-within:ring-[var(--ring-soft)]">
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-2">
              <span className="font-medium text-[var(--text)]">Editor</span>
              <span className="text-[var(--text-subtle)]">&middot;</span>
              <span>Plain text</span>
            </div>

            <div className="flex items-center gap-3">
              {lineCount > 0 && (
                <span className="tabular-nums text-[var(--text-subtle)]">
                  {lineCount} {lineCount === 1 ? 'line' : 'lines'}
                </span>
              )}
              {content.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded px-1.5 py-0.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Paste code, logs, or notes here..."
            spellCheck={false}
            autoFocus
            rows={15}
            aria-label="Paste content"
            className="mono block w-full resize-y bg-transparent p-4 text-[13.5px] leading-6 outline-none placeholder:text-[var(--text-subtle)] sm:p-5"
          />

          <div className="border-t border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-3">
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div
                    className={`h-full transition-all duration-150 ${
                      isOversized
                        ? 'bg-red-500'
                        : isNearLimit
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
                <span className="tabular-nums">
                  <span
                    className={
                      isOversized
                        ? 'font-semibold text-red-600 dark:text-red-400'
                        : isNearLimit
                          ? 'font-semibold text-amber-600 dark:text-amber-400'
                          : 'font-medium text-[var(--text)]'
                    }
                  >
                    {formatBytes(byteLength)}
                  </span>{' '}
                  / 200.0 KB
                </span>
              </div>

              <div className="hidden items-center gap-1.5 text-[11px] text-[var(--text-subtle)] sm:flex">
                <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[var(--text-muted)]">
                  {modKeyLabel}
                </kbd>
                <span>+</span>
                <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[var(--text-muted)]">
                  Enter
                </kbd>
                <span className="ml-0.5">to publish</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-medium text-[var(--text-muted)]">
                Expires in
              </span>

              <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-1">
                {TTL_PRESETS.map((preset) => {
                  const active = selectedPreset === preset.seconds;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setSelectedPreset(preset.seconds)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
                          : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setSelectedPreset('custom')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
                    selectedPreset === 'custom'
                      ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
                      : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Custom
                </button>
              </div>

              {selectedPreset === 'custom' && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={customValue}
                    onChange={(e) => setCustomValue(e.target.value)}
                    aria-label="Custom expiry duration"
                    className={`w-16 rounded-lg border bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium tabular-nums outline-none ${
                      isTtlInvalid
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-[var(--border)] focus:border-[var(--border-strong)]'
                    }`}
                  />
                  <select
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value as CustomUnit)}
                    aria-label="Custom expiry unit"
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium outline-none focus:border-[var(--border-strong)]"
                  >
                    <option value="minutes">min</option>
                    <option value="hours">hr</option>
                    <option value="days">days</option>
                  </select>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || isEmpty || isOversized || isTtlInvalid}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-text)] shadow-xs transition-all hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              {submitting ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <span>Publish snippet</span>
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
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </>
              )}
            </button>
          </div>

          {selectedPreset === 'custom' && (
            <p
              className={`text-xs ${
                isTtlInvalid
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {isTtlInvalid || resolvedTtlSeconds === null
                ? 'Custom expiry must be between 1 minute and 30 days.'
                : `Snippet will auto-delete after ${formatDurationSummary(resolvedTtlSeconds)}.`}
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
        )}
      </form>
    </div>
  );
}
