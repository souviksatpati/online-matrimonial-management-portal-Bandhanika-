interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

export function getCachedValue<T>(key: string): T | null {
  const existing = store.get(key) as CacheEntry<T> | undefined;
  return existing ? existing.data : null;
}

export function setCachedValue<T>(key: string, data: T, staleTimeMs = 60_000): void {
  store.set(key, { data, expiresAt: Date.now() + staleTimeMs });
}

export async function cachedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  staleTimeMs = 60_000
): Promise<T> {
  const now = Date.now();
  const existing = store.get(key) as CacheEntry<T> | undefined;
  if (existing && existing.expiresAt > now) {
    return existing.data;
  }

  const pending = inflight.get(key) as Promise<T> | undefined;
  if (pending) {
    return pending;
  }

  const promise = fetcher()
    .then((data) => {
      store.set(key, { data, expiresAt: Date.now() + staleTimeMs });
      inflight.delete(key);
      return data;
    })
    .catch((err) => {
      inflight.delete(key);
      throw err;
    });

  inflight.set(key, promise);
  return promise;
}

export function invalidateCachePrefix(prefix: string): void {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}
