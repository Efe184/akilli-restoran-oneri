import { LOCALES, type Locale } from "@/i18n/messages";
import {
  CATEGORY_IDS,
  PLACE_KINDS,
  PRICE_LEVELS,
  type CategoryId,
  type PlaceKind,
  type PriceLevel,
} from "@/lib/places/types";
import {
  MAX_DISTANCE_M,
  MIN_DISTANCE_M,
  type Preferences,
} from "@/lib/preferences";
import { sanitizeText } from "./sanitize";
import {
  CHAT_LIMITS,
  type ChatContext,
  type ChatPlace,
  type ChatRequest,
  type ChatTurn,
} from "./types";

export const MAX_PLACE_NAME_CHARS = 80;
/** Modelin cevabı 500 karakterden uzun olabilir; geçmişte yine de sınırlı tutulur. */
export const MAX_ASSISTANT_TURN_CHARS = 2_000;
const MAX_DISTANCE_FIELD_M = 100_000;
const STAR_VALUES = [1, 2, 3, 4, 5] as const;

type Obj = Record<string, unknown>;

function asObject(value: unknown): Obj | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Obj)
    : null;
}

function oneOf<T extends string | number>(list: readonly T[], value: unknown): T | null {
  return list.find((item) => item === value) ?? null;
}

/** Bilinen, tekrarsız değerlerden oluşan dizi; biri bile geçersizse null. */
function parseCategories(value: unknown): CategoryId[] | null {
  if (!Array.isArray(value) || value.length > CATEGORY_IDS.length) return null;
  const result: CategoryId[] = [];
  for (const item of value) {
    const id = oneOf(CATEGORY_IDS, item);
    if (id === null || result.includes(id)) return null;
    result.push(id);
  }
  return result;
}

function isFiniteInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function parseTurn(value: unknown): ChatTurn | null {
  const turn = asObject(value);
  if (!turn || typeof turn.content !== "string") return null;
  if (turn.role === "user") {
    if (Array.from(turn.content).length > CHAT_LIMITS.maxMessageChars) return null;
    const content = sanitizeText(turn.content, CHAT_LIMITS.maxMessageChars);
    return content ? { role: "user", content } : null;
  }
  if (turn.role === "assistant") {
    const content = sanitizeText(turn.content, MAX_ASSISTANT_TURN_CHARS, { keepMarkers: true });
    return content ? { role: "assistant", content } : null;
  }
  return null;
}

function parsePlace(value: unknown): ChatPlace | null {
  const place = asObject(value);
  if (!place || typeof place.name !== "string") return null;

  const kind: PlaceKind | null = oneOf(PLACE_KINDS, place.kind);
  const price: PriceLevel | null = oneOf(PRICE_LEVELS, place.price);
  const categories = parseCategories(place.categories);
  const name = sanitizeText(place.name, MAX_PLACE_NAME_CHARS);
  const { n, distanceM, score, stars } = place;

  if (!Number.isInteger(n) || !isFiniteInRange(n, 1, CHAT_LIMITS.maxPlaces)) return null;
  if (!isFiniteInRange(distanceM, 0, MAX_DISTANCE_FIELD_M)) return null;
  if (!isFiniteInRange(score, 0, 100)) return null;
  const starValue = stars === null ? null : oneOf(STAR_VALUES, stars);
  if (stars !== null && starValue === null) return null;
  if (!name || kind === null || price === null || categories === null) return null;
  if (typeof place.priceIsEstimated !== "boolean" || typeof place.favorite !== "boolean") {
    return null;
  }

  return {
    n,
    name,
    kind,
    categories,
    distanceM: Math.round(distanceM),
    price,
    priceIsEstimated: place.priceIsEstimated,
    score: Math.round(score),
    favorite: place.favorite,
    stars: starValue,
  };
}

function parsePlaces(value: unknown): ChatPlace[] | null {
  if (!Array.isArray(value) || value.length > CHAT_LIMITS.maxPlaces) return null;
  const places: ChatPlace[] = [];
  const seen = new Set<number>();
  for (const item of value) {
    const place = parsePlace(item);
    if (!place || seen.has(place.n)) return null;
    seen.add(place.n);
    places.push(place);
  }
  return places;
}

function parsePreferences(value: unknown): Preferences | null {
  const prefs = asObject(value);
  if (!prefs) return null;
  const categories = parseCategories(prefs.categories);
  const range = prefs.priceRange;
  if (categories === null) return null;
  if (!isFiniteInRange(prefs.maxDistanceM, MIN_DISTANCE_M, MAX_DISTANCE_M)) return null;
  if (!Array.isArray(range) || range.length !== 2) return null;
  const low = oneOf(PRICE_LEVELS, range[0]);
  const high = oneOf(PRICE_LEVELS, range[1]);
  if (low === null || high === null || low > high) return null;
  return { categories, maxDistanceM: Math.round(prefs.maxDistanceM), priceRange: [low, high] };
}

function parseContext(value: unknown): ChatContext | null {
  const context = asObject(value);
  if (!context) return null;
  const locale: Locale | null = oneOf(LOCALES, context.locale);
  const preferences = parsePreferences(context.preferences);
  const places = parsePlaces(context.places);
  if (locale === null || preferences === null || places === null) return null;
  return { locale, preferences, places };
}

/**
 * Güvenilmeyen gövdeyi doğrular ve temiz bir kopya üretir: bilinmeyen alanlar atılır,
 * serbest metinler temizlenir. Herhangi bir geçersizlikte null döner (kısmi kurtarma yok).
 */
export function parseChatRequest(body: unknown): ChatRequest | null {
  const root = asObject(body);
  if (!root || !Array.isArray(root.messages)) return null;
  if (root.messages.length < 1 || root.messages.length > CHAT_LIMITS.maxTurns) return null;

  const messages: ChatTurn[] = [];
  for (const item of root.messages) {
    const turn = parseTurn(item);
    if (!turn) return null;
    messages.push(turn);
  }
  if (messages[messages.length - 1].role !== "user") return null;

  const context = parseContext(root.context);
  return context ? { messages, context } : null;
}
