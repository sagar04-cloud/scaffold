import { Redis } from '@upstash/redis';

interface DevEntry {
  value: string;
  expiresAt: number;
}

const globalForRedis = globalThis as unknown as {
  __upstashRedis?: Redis;
  __devStore?: Map<string, DevEntry>;
  __devWarned?: boolean;
};

export function getUpstashCredentials(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';

  if (url && token) {
    return { url, token };
  }
  return null;
}

export function getUpstashRedis(): Redis | null {
  const creds = getUpstashCredentials();
  if (!creds) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'Missing UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN environment variables.'
      );
    }
    return null;
  }

  if (!globalForRedis.__upstashRedis) {
    globalForRedis.__upstashRedis = new Redis({
      url: creds.url,
      token: creds.token,
      keepAlive: false,
    });
  }
  return globalForRedis.__upstashRedis;
}

function getDevStore(): Map<string, DevEntry> {
  if (!globalForRedis.__devStore) {
    globalForRedis.__devStore = new Map();
  }
  if (!globalForRedis.__devWarned) {
    globalForRedis.__devWarned = true;
    console.warn(
      '[paste-share] UPSTASH_REDIS_REST_URL/TOKEN not set; using in-memory dev store.'
    );
  }
  return globalForRedis.__devStore;
}

function pruneExpiredDevEntries(store: Map<string, DevEntry>, now: number) {
  for (const [k, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(k);
    }
  }
}

export async function storeSet(
  key: string,
  value: string,
  ttlSeconds: number,
  options?: { nx?: boolean }
): Promise<boolean> {
  const redis = getUpstashRedis();
  if (redis) {
    const result = options?.nx
      ? await redis.set(key, value, { ex: ttlSeconds, nx: true })
      : await redis.set(key, value, { ex: ttlSeconds });
    return result !== null;
  }

  const store = getDevStore();
  const now = Date.now();
  pruneExpiredDevEntries(store, now);

  if (options?.nx) {
    const existing = store.get(key);
    if (existing && existing.expiresAt > now) {
      return false;
    }
  }

  store.set(key, {
    value,
    expiresAt: now + ttlSeconds * 1000,
  });
  return true;
}

export async function storeGet(key: string): Promise<unknown> {
  const redis = getUpstashRedis();
  if (redis) {
    return redis.get(key);
  }

  const store = getDevStore();
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

export async function storeDel(key: string): Promise<void> {
  const redis = getUpstashRedis();
  if (redis) {
    await redis.del(key);
    return;
  }

  getDevStore().delete(key);
}
