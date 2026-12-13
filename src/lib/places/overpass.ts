import type { Coordinates } from "@/lib/geo";
import { deriveCategories, estimatePrice } from "./categories";
import { PLACE_KINDS, type Place, type PlaceKind } from "./types";

/**
 * Gecikmeli yarışta denenen herkese açık sunucular; sıra tercih sırasıdır.
 * Doğrulama 2026-12-13, Eskişehir merkezi, 150 m, amenity=cafe, gerçek istek:
 * - overpass-api.de: resmi örnek, kullanım koşulları uygulamalara pek izin vermiyor; o gün 25 sn'de yanıtsız.
 * - overpass.openstreetmap.fr: 3/3 geçerli JSON, ~0,6 sn, veri güncel; OSM wiki listesinde YOK, kullanım koşulu doğrulanamadı.
 * - ovp.dresel.systems: 2/3 geçerli (biri duplicate_query hatası), 0,6-1,1 sn, veri günlük güncellenir (~30 sa eski); wiki: ücretsiz, anahtarsız.
 * - maps.vk.com: 2/3 geçerli (biri 504), ~10 sn, veri güncel; wiki: her projede serbest. Yavaş olduğu için son çare.
 * overpass.private.coffee ve overpass.kumi.systems 200 dönüp "runtime error" HTML'i verdiği için yok.
 */
export const OVERPASS_SERVERS: readonly string[] = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://ovp.dresel.systems/api/interpreter",
  "https://maps.vk.com/osm/tools/overpass/api/interpreter",
];

interface BoundingBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

/**
 * Yalnızca bir bölgeyi kapsayan sunucular. Kapsam dışı bir noktada bu sunucu hızlıca
 * "geçerli ama boş" yanıt verip yarışı kazanır; bu yüzden merkez kutunun dışındaysa denenmez.
 * dresel Avrupa uzantısı: Türkiye'yi (26-45 D, 36-42 K) kapsayan geniş kutu.
 */
const SERVER_COVERAGE: Readonly<Record<string, BoundingBox>> = {
  "https://ovp.dresel.systems/api/interpreter": { south: 34, west: -25, north: 72, east: 45 },
};

function covers(server: string, center: Coordinates): boolean {
  const box = SERVER_COVERAGE[server];
  if (!box) return true;
  return center.lat >= box.south && center.lat <= box.north && center.lon >= box.west && center.lon <= box.east;
}

/** Sıradaki sunucuya da istek açmadan önce ilk sunucuyu bekleme süresi. */
export const OVERPASS_HEDGE_DELAY_MS = 3_000;
/**
 * Aynı anda açık kalabilecek istek sayısı. Hepsi yavaşsa bile en fazla 3 sunucuya yüklenilir;
 * yer boşalınca (hata ya da zaman aşımı) sıradaki başlar. Herkese açık sunucuların
 * IP başına eşzamanlı sorgu sınırı olabiliyor (dresel: 4).
 */
export const OVERPASS_MAX_PARALLEL = 3;
/** Tek bir sunucu isteğinin istemci tarafı zaman aşımı. */
export const OVERPASS_ATTEMPT_TIMEOUT_MS = 12_000;
/** Sunucuya söylenen sorgu zaman aşımı (sn); istemci zaman aşımından kısa olmalı. */
const OVERPASS_QUERY_TIMEOUT_S = 10;

const DEFAULT_USER_AGENT = "akilli-restoran-oneri/0.1";

export function buildOverpassQuery(center: Coordinates, radiusM: number): string {
  const around = `around:${Math.round(radiusM)},${center.lat},${center.lon}`;
  return (
    `[out:json][timeout:${OVERPASS_QUERY_TIMEOUT_S}];(` +
    `nwr(${around})["amenity"~"^(restaurant|fast_food|cafe|ice_cream)$"];` +
    `nwr(${around})["shop"~"^(bakery|pastry|confectionery)$"];` +
    `);out center tags;`
  );
}

type Tags = Readonly<Record<string, string>>;

interface RawElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags: Tags;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function toTags(value: unknown): Tags {
  if (!isRecord(value)) return {};
  const tags: Record<string, string> = {};
  for (const [key, v] of Object.entries(value)) {
    if (typeof v === "string") tags[key] = v;
  }
  return tags;
}

function toRawElement(value: unknown): RawElement | null {
  if (!isRecord(value)) return null;
  const { type, id, lat, lon, center, tags } = value;
  if (typeof type !== "string" || !isFiniteNumber(id)) return null;
  const element: RawElement = { type, id, tags: toTags(tags) };
  if (isFiniteNumber(lat) && isFiniteNumber(lon)) {
    element.lat = lat;
    element.lon = lon;
  }
  if (isRecord(center) && isFiniteNumber(center.lat) && isFiniteNumber(center.lon)) {
    element.center = { lat: center.lat, lon: center.lon };
  }
  return element;
}

function getElements(raw: unknown): unknown[] {
  if (isRecord(raw) && Array.isArray(raw.elements)) return raw.elements;
  return [];
}

function clean(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

const AMENITY_KINDS: readonly PlaceKind[] = PLACE_KINDS.filter((kind) => kind !== "bakery");
const BAKERY_SHOPS: readonly string[] = ["bakery", "pastry", "confectionery"];

/**
 * Mekan türü. `amenity` öncelikli: bir öğede ikisi de varsa (ör. kafe olan bir fırın) yemek-içme
 * işlevini `amenity` söyler, `shop` ise yalnızca satış yerini. Desteklenmeyen bir `amenity` varsa
 * (ör. bar) `shop` yine de bakılır, çünkü sorgu öğeyi `shop` etiketi yüzünden de getirmiş olabilir.
 */
export function resolvePlaceKind(tags: Tags): PlaceKind | null {
  const amenity = AMENITY_KINDS.find((kind) => kind === tags.amenity);
  if (amenity) return amenity;
  return BAKERY_SHOPS.includes(tags.shop ?? "") ? "bakery" : null;
}

/** `addr:*` etiketlerinden tek satırlık adres; kullanılabilir parça yoksa null. */
export function buildAddress(tags: Tags): string | null {
  const full = clean(tags["addr:full"]);
  if (full) return full;

  const street = clean(tags["addr:street"]);
  const houseNumber = clean(tags["addr:housenumber"]);
  // Sokaksız bir bina numarası tek başına anlamsız.
  const streetLine = street ? (houseNumber ? `${street} ${houseNumber}` : street) : null;

  const parts: string[] = [];
  const seen = new Set<string>();
  for (const part of [
    streetLine,
    clean(tags["addr:neighbourhood"]),
    clean(tags["addr:district"]),
    clean(tags["addr:city"]),
  ]) {
    if (!part) continue;
    const key = part.toLocaleLowerCase("tr-TR");
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(part);
  }
  return parts.length > 0 ? parts.join(", ") : null;
}

/** Ham Overpass JSON'unu `Place[]`'e çevirir: adsız ve konumsuz öğeler elenir, kimlikler tekrar etmez. */
export function normalizeOverpassResponse(raw: unknown): Place[] {
  const places: Place[] = [];
  const seen = new Set<string>();

  for (const item of getElements(raw)) {
    const element = toRawElement(item);
    if (!element) continue;

    const name = clean(element.tags.name);
    const kind = resolvePlaceKind(element.tags);
    if (!name || !kind) continue;

    const position: Coordinates | null =
      element.type === "node" && element.lat !== undefined && element.lon !== undefined
        ? { lat: element.lat, lon: element.lon }
        : element.center ?? null;
    if (!position) continue;

    const id = `${element.type}/${element.id}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const categories = deriveCategories(kind, element.tags.cuisine);
    places.push({
      id,
      name,
      kind,
      categories,
      position,
      address: buildAddress(element.tags),
      estimatedPrice: estimatePrice(kind, categories),
      openingHours: clean(element.tags.opening_hours),
      phone: clean(element.tags.phone) ?? clean(element.tags["contact:phone"]),
      website: clean(element.tags.website) ?? clean(element.tags["contact:website"]),
    });
  }
  return places;
}

export interface FetchPlacesOptions {
  servers?: readonly string[];
  timeoutMs?: number;
  hedgeDelayMs?: number;
  fetchImpl?: typeof fetch;
}

/** Son başarılı sunucu; sonraki çağrılarda ilk sırada denenir. */
let preferredServer: string | null = null;

/** Testler için "yapışkan" tercihi sıfırlar. */
export function resetPreferredOverpassServer(): void {
  preferredServer = null;
}

function orderServers(servers: readonly string[], center: Coordinates): string[] {
  const usable = servers.filter((server) => covers(server, center));
  if (preferredServer === null || !usable.includes(preferredServer)) return usable;
  return [preferredServer, ...usable.filter((server) => server !== preferredServer)];
}

/** Sunucu 200 dönüp gövdede hata bildirebiliyor; bu yüzden gövde de doğrulanır. */
async function fetchFromServer(
  server: string,
  query: string,
  timeoutMs: number,
  fetchImpl: typeof fetch,
  cancelSignal: AbortSignal,
): Promise<unknown> {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), timeoutMs);
  try {
    const response = await fetchImpl(server, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": process.env.OVERPASS_USER_AGENT ?? DEFAULT_USER_AGENT,
      },
      body: new URLSearchParams({ data: query }).toString(),
      // Ya kendi zaman aşımı ya da yarışı kazanan başka isteğin iptali.
      signal: AbortSignal.any([timeout.signal, cancelSignal]),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body: unknown = await response.json();
    if (!isRecord(body) || !Array.isArray(body.elements)) {
      throw new Error("Beklenmeyen yanıt biçimi");
    }
    if (typeof body.remark === "string" && /error|timed out/i.test(body.remark)) {
      throw new Error(`Overpass: ${body.remark}`);
    }
    return body;
  } finally {
    clearTimeout(timer);
  }
}

function describeError(error: unknown): string {
  if (!(error instanceof Error)) return "bilinmeyen hata";
  return error.name === "AbortError" ? "zaman aşımı" : error.message;
}

/**
 * Gecikmeli yarış: önce tercih edilen sunucuya istek atılır. Yanıt `hedgeDelayMs` içinde
 * gelmezse ya da istek hata verirse sıradaki sunucuya da istek açılır; önceki istek iptal
 * edilmez, yarışırlar. İlk BAŞARILI yanıt kazanır ve diğer istekler iptal edilir.
 * Böylece yavaş/ölü bir sunucu yüzünden tam zaman aşımı beklenmez.
 */
export function fetchPlacesFromOverpass(
  center: Coordinates,
  radiusM: number,
  options: FetchPlacesOptions = {},
): Promise<Place[]> {
  const {
    servers = OVERPASS_SERVERS,
    timeoutMs = OVERPASS_ATTEMPT_TIMEOUT_MS,
    hedgeDelayMs = OVERPASS_HEDGE_DELAY_MS,
    fetchImpl = fetch,
  } = options;
  const query = buildOverpassQuery(center, radiusM);
  const ordered = orderServers(servers, center);
  const cancelLosers = new AbortController();
  if (ordered.length === 0) return Promise.reject(new Error("Overpass sunucu listesi boş"));

  return new Promise<Place[]>((resolve, reject) => {
    const failures: string[] = [];
    let nextIndex = 0;
    let running = 0;
    let settled = false;
    let hedgeTimer: ReturnType<typeof setTimeout> | undefined;

    const startNext = (): void => {
      clearTimeout(hedgeTimer);
      const server = ordered[nextIndex++];
      running++;

      fetchFromServer(server, query, timeoutMs, fetchImpl, cancelLosers.signal).then(
        (body) => {
          if (settled) return;
          settled = true;
          clearTimeout(hedgeTimer);
          cancelLosers.abort();
          preferredServer = server;
          resolve(normalizeOverpassResponse(body));
        },
        (error: unknown) => {
          if (settled) return;
          running--;
          failures.push(`${new URL(server).host}: ${describeError(error)}`);
          if (nextIndex < ordered.length) {
            startNext(); // hata geldi: gecikmeyi beklemeden sıradakini başlat
          } else if (running === 0) {
            settled = true;
            reject(new Error(`Overpass sunucularının hiçbiri yanıt vermedi (${failures.join("; ")})`));
          }
        },
      );

      // Üst sınıra ulaşıldıysa zamanlayıcı yeni istek açmaz; bir istek bitince zaten sıradaki başlar.
      if (nextIndex < ordered.length) {
        hedgeTimer = setTimeout(() => {
          if (running < OVERPASS_MAX_PARALLEL) startNext();
        }, hedgeDelayMs);
      }
    };

    startNext();
  });
}
