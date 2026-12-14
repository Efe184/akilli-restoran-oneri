import type { Locale } from "@/i18n/messages";
import type { Preferences } from "@/lib/preferences";
import type { CategoryId, PlaceKind, PriceLevel } from "@/lib/places/types";

export type ChatRole = "user" | "assistant";

export interface ChatTurn {
  role: ChatRole;
  content: string;
}

/** Modele giden mekan satırı. Koordinat ve OSM kimliği GÖNDERİLMEZ; `n` konuşma içi sıra numarasıdır. */
export interface ChatPlace {
  /** 1…CHAT_LIMITS.maxPlaces; model mekanı [#n] ile anar. */
  n: number;
  name: string;
  kind: PlaceKind;
  categories: CategoryId[];
  /** Tam sayıya yuvarlanmış. */
  distanceM: number;
  price: PriceLevel;
  priceIsEstimated: boolean;
  /** 0…100 */
  score: number;
  favorite: boolean;
  stars: 1 | 2 | 3 | 4 | 5 | null;
}

export interface ChatContext {
  locale: Locale;
  preferences: Preferences;
  /** En çok CHAT_LIMITS.maxPlaces. */
  places: ChatPlace[];
}

export interface ChatRequest {
  /** Son mesaj kullanıcıdan; en çok 12 tur. */
  messages: ChatTurn[];
  context: ChatContext;
}

export const CHAT_ERROR_CODES = [
  "not_configured",
  "invalid_request",
  "rate_limited",
  "provider_busy",
  "provider_error",
  "network_error",
] as const;

export type ChatErrorCode = (typeof CHAT_ERROR_CODES)[number];

export function isChatErrorCode(value: unknown): value is ChatErrorCode {
  return (
    typeof value === "string" &&
    (CHAT_ERROR_CODES as readonly string[]).includes(value)
  );
}

/** `GET /api/chat` yanıtı. */
export type ChatStatusResponse = { enabled: boolean };

/** Hata durumunda `POST /api/chat` yanıtı. */
export type ChatErrorResponse = { error: ChatErrorCode };

/** Asistanın önerebileceği tercih değişikliği; alanların hepsi isteğe bağlı. */
export interface PreferencePatch {
  categories?: CategoryId[];
  maxDistanceM?: number;
  priceRange?: [PriceLevel, PriceLevel];
}

export type ChatSegment =
  | { type: "text"; text: string }
  | { type: "place"; n: number }
  | { type: "proposal"; patch: PreferencePatch };

/**
 * Mekan sayısı, sağlayıcının ücretsiz katmandaki dakikalık token sınırına (8.000) göre seçildi:
 * 40 mekanlı istek yaklaşık 2.200 token tutup dakikada 3 soruya izin veriyordu; 25 mekanda yaklaşık 1.500.
 */
export const CHAT_LIMITS = {
  maxPlaces: 25,
  maxTurns: 12,
  maxMessageChars: 500,
  maxOutputTokens: 700,
} as const;

/**
 * Modelin yazdığı işaretler (kullanıcı görmez):
 * - Mekan: `[#7]`
 * - Tercih teklifi: `[[tercih mesafe=3000]]`, `[[tercih kategoriler=cafe,dessert]]`,
 *   `[[tercih fiyat=1-2]]`; alanlar boşlukla birleşebilir:
 *   `[[tercih mesafe=2000 fiyat=1-2]]`.
 * Anahtarlar dilden bağımsız sabittir. Geçersiz ya da listede olmayan işaret atılır.
 */
export const PROPOSAL_KEYS = {
  distance: "mesafe",
  categories: "kategoriler",
  price: "fiyat",
} as const;

/** Teklif işaretinin ön eki: `[[tercih ...]]`. */
export const PROPOSAL_PREFIX = "tercih";
