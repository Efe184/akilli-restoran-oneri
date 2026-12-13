import type { Coordinates } from "@/lib/geo";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse";
const DEFAULT_USER_AGENT = "akilli-restoran-oneri/0.1";
/** Nominatim kullanım kuralı: saniyede en fazla bir istek. */
const MIN_INTERVAL_MS = 1_000;
const REQUEST_TIMEOUT_MS = 8_000;
const CACHE_TTL_MS = 24 * 60 * 60 * 1_000;
const CACHE_MAX_ENTRIES = 500;
/** Sıra bu kadar uzarsa yeni istekler hemen reddedilir; kullanıcı beklemesin, kuyruk şişmesin. */
const MAX_PENDING = 10;

interface CacheEntry {
  address: string | null;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<string | null>>();

// Tüm istekler tek bir zincirde sıralanır; her istek bir öncekinin başlangıcından en az 1 sn sonra gider.
let queueTail: Promise<void> = Promise.resolve();
let lastStartedAt = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queueTail.then(async () => {
    const wait = lastStartedAt + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastStartedAt = Date.now();
    return task();
  });
  queueTail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function cacheKey({ lat, lon }: Coordinates): string {
  // 4 ondalık yaklaşık 11 m; aynı binadaki mekanlar aynı girdiyi paylaşır.
  return `${lat.toFixed(4)},${lon.toFixed(4)}`;
}

function readCache(key: string): CacheEntry | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return entry;
}

function writeCache(key: string, address: string | null): void {
  cache.delete(key);
  cache.set(key, { address, expiresAt: Date.now() + CACHE_TTL_MS });
  while (cache.size > CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next();
    if (oldest.done) break;
    cache.delete(oldest.value);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

/** Nominatim `address` nesnesinden okunur tek satır; boşsa null. */
export function formatNominatimAddress(address: unknown): string | null {
  if (!isRecord(address)) return null;
  const road = str(address.road) ?? str(address.pedestrian) ?? str(address.footway);
  const houseNumber = str(address.house_number);
  const roadLine = road ? (houseNumber ? `${road} ${houseNumber}` : road) : null;
  const parts: string[] = [];
  for (const part of [
    roadLine,
    str(address.suburb) ?? str(address.neighbourhood) ?? str(address.quarter),
    str(address.city_district) ?? str(address.county),
    str(address.city) ?? str(address.town) ?? str(address.village) ?? str(address.province),
  ]) {
    if (part && !parts.includes(part)) parts.push(part);
  }
  return parts.length > 0 ? parts.join(", ") : null;
}

async function requestAddress(position: Coordinates): Promise<string | null> {
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", String(position.lat));
  url.searchParams.set("lon", String(position.lon));
  url.searchParams.set("zoom", "18");
  url.searchParams.set("addressdetails", "1");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": process.env.NOMINATIM_USER_AGENT || DEFAULT_USER_AGENT,
        "Accept-Language": "tr,en;q=0.5",
      },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Nominatim HTTP ${response.status}`);
    const body: unknown = await response.json();
    // Okyanus gibi adressiz noktalarda Nominatim { error } döner; bu hata değil, "adres yok" demektir.
    if (!isRecord(body) || "error" in body) return null;
    return formatNominatimAddress(body.address);
  } finally {
    clearTimeout(timer);
  }
}

/** Koordinattan okunur adres. Adres bulunamazsa null; ağ/sunucu hatasında fırlatır (hata önbelleğe alınmaz). */
export function reverseGeocode(position: Coordinates): Promise<string | null> {
  const key = cacheKey(position);
  const cached = readCache(key);
  if (cached) return Promise.resolve(cached.address);

  const pending = inFlight.get(key);
  if (pending) return pending;

  if (inFlight.size >= MAX_PENDING) {
    return Promise.reject(new Error("Nominatim kuyruğu dolu"));
  }

  const promise = enqueue(() => requestAddress(position))
    .then((address) => {
      writeCache(key, address);
      return address;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return promise;
}
