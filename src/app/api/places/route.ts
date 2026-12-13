import type { NextRequest } from "next/server";
import { fetchPlacesFromOverpass } from "@/lib/places/overpass";
import type { ApiError, PlacesResponse } from "@/lib/places/types";

const MIN_RADIUS_M = 100;
const MAX_RADIUS_M = 5_100;
const DEFAULT_RADIUS_M = 1_500;
const CACHE_TTL_MS = 10 * 60 * 1_000;
const CACHE_MAX_ENTRIES = 200;
const CDN_CACHE_CONTROL = "public, s-maxage=600, stale-while-revalidate=300";

interface CacheEntry {
  body: PlacesResponse;
  expiresAt: number;
}

// Süreç belleğinde tutulur; sunucusuz ortamda örnekler arasında paylaşılmaz, asıl paylaşımlı önbellek CDN'dir.
const cache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<PlacesResponse>>();

function errorResponse(message: string, status: number): Response {
  const body: ApiError = { error: message };
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Parametre yoksa null; sayı değilse NaN döner. `Number("")` 0 verdiği için boş değer ayrıca ele alınır. */
function readNumber(params: URLSearchParams, name: string): number | null {
  const raw = params.get(name);
  if (raw === null || raw.trim() === "") return null;
  return Number(raw);
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round3 = (value: number) => Math.round(value * 1_000) / 1_000;

function trimCache(now: number): void {
  for (const [key, entry] of cache) {
    if (entry.expiresAt <= now) cache.delete(key);
  }
  while (cache.size >= CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next();
    if (oldest.done) break;
    cache.delete(oldest.value);
  }
}

function json(body: PlacesResponse, cacheStatus: "HIT" | "MISS"): Response {
  return Response.json(body, {
    headers: { "Cache-Control": CDN_CACHE_CONTROL, "X-Cache": cacheStatus },
  });
}

export async function GET(request: NextRequest): Promise<Response> {
  // searchParams okumak, Cache Components altında rotayı istek zamanında (dinamik) çalıştırır.
  const params = request.nextUrl.searchParams;
  const lat = readNumber(params, "lat");
  const lon = readNumber(params, "lon");
  const radius = readNumber(params, "radius") ?? DEFAULT_RADIUS_M;

  if (lat === null || lon === null) {
    return errorResponse("lat ve lon zorunludur", 400);
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(radius)) {
    return errorResponse("lat, lon ve radius sayı olmalıdır", 400);
  }

  const center = {
    lat: round3(clamp(lat, -90, 90)),
    lon: round3(clamp(lon, -180, 180)),
  };
  const radiusM = Math.round(clamp(radius, MIN_RADIUS_M, MAX_RADIUS_M));
  const key = `${center.lat},${center.lon},${radiusM}`;

  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > now) return json(cached.body, "HIT");

  let pending = inFlight.get(key);
  if (!pending) {
    pending = fetchPlacesFromOverpass(center, radiusM)
      .then((places): PlacesResponse => {
        const body: PlacesResponse = { places, fetchedAt: new Date().toISOString() };
        trimCache(Date.now());
        cache.set(key, { body, expiresAt: Date.now() + CACHE_TTL_MS });
        return body;
      })
      .finally(() => inFlight.delete(key));
    inFlight.set(key, pending);
  }

  try {
    return json(await pending, "MISS");
  } catch (error) {
    console.error("[api/places]", error);
    return errorResponse("Mekan verisi şu anda alınamıyor", 502);
  }
}
