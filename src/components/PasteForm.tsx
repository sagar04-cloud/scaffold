'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_TTL_SECONDS,
  MAX_PASTE_BYTES,
  MAX_TTL_SECONDS,
  MIN_TTL_SECONDS,
  TTL_PRESETS,
  formatBytes,
} from '@/lib/constants';

type CustomUnit = 'minutes' | 'hours' | 'days';

const UNIT_SECONDS: Record<CustomUnit, number> = {
  minutes: 60,
  hours: 3600,
  days: 86400,
};

export function PasteForm() {
  const router = useRouter();
  const [content, setContent] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<number | 'custom'>(
    DEFAULT_TTL_SECONDS
  );
  const [customValue, setCustomValue] = useState('30');
  const [customUnit, setCustomUnit] = useState<CustomUnit>('minutes');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const byteLength = useMemo(
    () => new TextEncoder().encode(content).length,
    [content]
  );

  const isOversized = byteLength > MAX_PASTE_BYTES;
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
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <textarea
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Paste text or code here..."
          spellCheck={false}
          autoFocus
          rows={16}
          aria-label="Paste content"
          className="mono block w-full resize-y bg-transparent p-4 text-sm leading-relaxed outline-none placeholder:text-[var(--text-muted)]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2 text-xs text-[var(--text-muted)]">
          <span>
            <span
              className={
                isOversized
                  ? 'font-medium text-red-600 dark:text-red-400'
                  : byteLength > MAX_PASTE_BYTES * 0.9
                    ? 'font-medium text-amber-600 dark:text-amber-400'
                    : ''
              }
            >
              {formatBytes(byteLength)}
            </span>{' '}
            / 200.0 KB
          </span>
          <span className="hidden sm:inline">Ctrl/Cmd + Enter to publish</span>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)] mr-1">
            Expires in
          </span>

          {TTL_PRESETS.map((preset) => {
            const active = selectedPreset === preset.seconds;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setSelectedPreset(preset.seconds)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                    : 'bg-[var(--surface-muted)] text-[var(--text)] hover:opacity-80'
                }`}
              >
                {preset.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSelectedPreset('custom')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              selectedPreset === 'custom'
                ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                : 'bg-[var(--surface-muted)] text-[var(--text)] hover:opacity-80'
            }`}
          >
            Custom
          </button>

          {selectedPreset === 'custom' && (
            <div className="flex items-center gap-1.5 ml-1">
              <input
                type="number"
                min={1}
                step={1}
                value={customValue}
                onChange={(e) => setCustomValue(e.target.value)}
                aria-label="Custom expiry duration"
                className="w-16 rounded-md border border-[var(--border)] bg-transparent px-2 py-1 text-xs outline-none focus:border-[var(--text)]"
              />
              <select
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value as CustomUnit)}
                aria-label="Custom expiry unit"
                className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs outline-none focus:border-[var(--text)]"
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
          className="inline-flex items-center justify-center rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-text)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          {submitting ? 'Publishing...' : 'Publish'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}
    </form>
  );
}
