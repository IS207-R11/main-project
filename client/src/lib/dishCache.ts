interface CacheEntry {
  timestamp: number;
  payload: any;
}

const dishCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes TTL

export function getCachedDishes(key: string) {
  const item = dishCache.get(key);
  if (item && Date.now() - item.timestamp < CACHE_TTL_MS) {
    return item.payload;
  }
  return null;
}

export function setCachedDishes(key: string, payload: any) {
  dishCache.set(key, { timestamp: Date.now(), payload });
  if (dishCache.size > 250) {
    const oldest = dishCache.keys().next().value;
    if (oldest) dishCache.delete(oldest);
  }
}

export function invalidateDishCache(userId?: string | number) {
  if (!userId) {
    dishCache.clear();
    return;
  }
  for (const key of dishCache.keys()) {
    if (key.includes(`user_id=${userId}`)) {
      dishCache.delete(key);
    }
  }
}
