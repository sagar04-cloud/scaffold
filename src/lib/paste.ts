import { nanoid } from 'nanoid';
import { PASTE_ID_REGEX } from './constants';
import { storeDel, storeGet, storeSet } from './redis';

export interface StoredPaste {
  content: string;
  createdAt: number;
  expiresAt: number;
}

export interface PasteRecord extends StoredPaste {
  id: string;
}

const MAX_ID_ATTEMPTS = 3;
const pasteKey = (id: string) => `paste:${id}`;

export async function createPaste(
  content: string,
  ttlSeconds: number
): Promise<PasteRecord> {
  for (let attempt = 0; attempt < MAX_ID_ATTEMPTS; attempt++) {
    const id = nanoid(10);
    const createdAt = Date.now();
    const expiresAt = createdAt + ttlSeconds * 1000;

    const payload: StoredPaste = {
      content,
      createdAt,
      expiresAt,
    };

    const inserted = await storeSet(
      pasteKey(id),
      JSON.stringify(payload),
      ttlSeconds,
      { nx: true }
    );

    if (inserted) {
      return {
        id,
        ...payload,
      };
    }
  }

  throw new Error('Failed to allocate a unique paste ID.');
}

function parseStoredPaste(raw: unknown): StoredPaste | null {
  if (!raw) return null;

  let data: unknown = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }
  }

  if (
    typeof data === 'object' &&
    data !== null &&
    'content' in data &&
    'createdAt' in data &&
    'expiresAt' in data
  ) {
    const candidate = data as Record<string, unknown>;
    if (
      typeof candidate.content === 'string' &&
      typeof candidate.createdAt === 'number' &&
      typeof candidate.expiresAt === 'number'
    ) {
      return {
        content: candidate.content,
        createdAt: candidate.createdAt,
        expiresAt: candidate.expiresAt,
      };
    }
  }

  return null;
}

export async function getPaste(id: string): Promise<PasteRecord | null> {
  if (!PASTE_ID_REGEX.test(id)) {
    return null;
  }

  const raw = await storeGet(pasteKey(id));
  const parsed = parseStoredPaste(raw);
  if (!parsed) {
    return null;
  }

  // Server-side expiry enforcement on every read
  if (parsed.expiresAt <= Date.now()) {
    await storeDel(pasteKey(id));
    return null;
  }

  return {
    id,
    ...parsed,
  };
}
