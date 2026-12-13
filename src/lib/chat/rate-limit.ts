/** Pencere başına izin verilen istek sayısı. */
export const RATE_LIMIT_MAX_REQUESTS = 8;
export const RATE_LIMIT_WINDOW_MS = 60_000;
/** Bellek sınırı: bu kadar farklı anahtardan sonra en eski kayıt atılır. */
export const RATE_LIMIT_MAX_KEYS = 1_000;

export interface RateLimitResult {
  allowed: boolean;
  /** İzin verilmediyse en erken ne kadar sonra yeniden denenebilir. */
  retryAfterMs: number;
}

export interface RateLimiter {
  check(key: string, now: number): RateLimitResult;
}

export interface RateLimiterOptions {
  maxRequests?: number;
  windowMs?: number;
  maxKeys?: number;
}

/**
 * Bellek içi, anahtar başına kayan pencereli sınırlayıcı. En iyi çabadır: sunucusuz ortamda her örneğin
 * kendi belleği vardır ve örnekler yeniden başlayınca sayaç sıfırlanır; kesin koruma için ortak
 * bir depo (ör. Redis) ya da platform düzeyinde sınır gerekir. Zaman parametre olarak verilir.
 */
export function createRateLimiter(options: RateLimiterOptions = {}): RateLimiter {
  const maxRequests = options.maxRequests ?? RATE_LIMIT_MAX_REQUESTS;
  const windowMs = options.windowMs ?? RATE_LIMIT_WINDOW_MS;
  const maxKeys = options.maxKeys ?? RATE_LIMIT_MAX_KEYS;
  // Her anahtar için, pencere içindeki kabul edilmiş isteklerin zamanları (artan sırada).
  const hits = new Map<string, number[]>();

  function evict(now: number): void {
    for (const [key, times] of hits) {
      if (times[times.length - 1] <= now - windowMs) hits.delete(key);
    }
    while (hits.size >= maxKeys) {
      const oldest = hits.keys().next();
      if (oldest.done) break;
      hits.delete(oldest.value);
    }
  }

  return {
    check(key, now) {
      const recent = (hits.get(key) ?? []).filter((time) => time > now - windowMs);
      if (recent.length >= maxRequests) {
        hits.set(key, recent);
        return { allowed: false, retryAfterMs: recent[0] + windowMs - now };
      }
      // Yeni anahtar eklenmeden önce yer açılır; reddedilen istekler sayaca yazılmaz.
      if (!hits.has(key)) evict(now);
      hits.delete(key); // Map sırası "en son kullanılan sonda" kalsın.
      hits.set(key, [...recent, now]);
      return { allowed: true, retryAfterMs: 0 };
    },
  };
}
