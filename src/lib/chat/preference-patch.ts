import type { Locale, MessageKey } from "@/i18n/messages";
import { categoryMessageKey } from "@/i18n/keys";
import { formatDistance, formatPriceLevel } from "@/lib/format";
import { MIN_DISTANCE_M, type Preferences } from "@/lib/preferences";
import type { PriceLevel } from "@/lib/places/types";
import {
  isPriceLevel,
  normalizeCategories,
  normalizeDistance,
  normalizePriceRange,
} from "@/stores/preferences-store";
import { PROPOSAL_KEYS, type PreferencePatch } from "./types";

export type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

type PatchField = keyof typeof PROPOSAL_KEYS;

/** Sabit Türkçe anahtarlar ve İngilizce eşdeğerleri; model karıştırabilir. */
const KEY_ALIASES: Record<PatchField, readonly string[]> = {
  distance: [PROPOSAL_KEYS.distance, "distance"],
  categories: [PROPOSAL_KEYS.categories, "kategori", "categories", "category"],
  price: [PROPOSAL_KEYS.price, "price"],
};

const ALIAS_TO_FIELD = new Map<string, PatchField>(
  (Object.keys(KEY_ALIASES) as PatchField[]).flatMap((field) =>
    KEY_ALIASES[field].map((alias): [string, PatchField] => [alias, field]),
  ),
);

// Uzun takma adlar önce gelir ("kategoriler", "kategori"den önce denenmeli).
const KEY_PATTERN = new RegExp(
  `(?<![\\p{L}])(${[...ALIAS_TO_FIELD.keys()].sort((a, b) => b.length - a.length).join("|")})\\s*[=:]\\s*`,
  "giu",
);

/** `mesafe=3000 fiyat=1-2` gövdesini (anahtar, değer) çiftlerine böler; değerler boşluk içerebilir ("3 km"). */
function splitFields(raw: string): { field: PatchField; value: string }[] {
  const matches = [...raw.matchAll(KEY_PATTERN)];
  return matches.flatMap((match, i) => {
    const field = ALIAS_TO_FIELD.get(match[1].toLowerCase());
    if (!field) return [];
    const start = (match.index ?? 0) + match[0].length;
    const end = matches[i + 1]?.index ?? raw.length;
    return [{ field, value: raw.slice(start, end).trim() }];
  });
}

function parseDistance(value: string): number | null {
  const match = /^(\d+(?:[.,]\d+)?)\s*(km|m)?$/i.exec(value);
  if (!match) return null;
  const amount = Number(match[1].replace(",", "."));
  const unit = match[2]?.toLowerCase();
  // Birimsiz ve en küçük mesafeden düşük sayı ("mesafe=3") metre olamaz; kilometre sayılır.
  const meters = unit === "km" || (!unit && amount < MIN_DISTANCE_M) ? amount * 1000 : amount;
  return normalizeDistance(meters);
}

function parsePriceRange(value: string): [PriceLevel, PriceLevel] | null {
  const match = /^(\d)(?:\s*(?:-|–|—|\.\.|,|\/|to)\s*(\d))?$/i.exec(value);
  if (!match) return null;
  const low = Number(match[1]);
  const high = match[2] === undefined ? low : Number(match[2]);
  if (!isPriceLevel(low) || !isPriceLevel(high)) return null;
  return normalizePriceRange(low, high);
}

function parseCategories(value: string): PreferencePatch["categories"] {
  const ids = value
    .toLowerCase()
    .split(/[\s,;|/]+/)
    .map((part) => part.replace(/-/g, "_"));
  const valid = normalizeCategories(ids);
  return valid.length > 0 ? valid : undefined;
}

/**
 * `[[tercih ...]]` gövdesini çözer ve doğrular. Geçersiz alan sessizce atılır;
 * hiç geçerli alan kalmazsa `null` döner.
 */
export function parsePreferencePatch(raw: string): PreferencePatch | null {
  const patch: PreferencePatch = {};
  for (const { field, value } of splitFields(raw)) {
    // Aynı alan tekrar gelirse ilk geçerli değer kalır.
    if (field === "distance" && patch.maxDistanceM === undefined) {
      const meters = parseDistance(value);
      if (meters !== null) patch.maxDistanceM = meters;
    } else if (field === "price" && patch.priceRange === undefined) {
      const range = parsePriceRange(value);
      if (range) patch.priceRange = range;
    } else if (field === "categories" && patch.categories === undefined) {
      const categories = parseCategories(value);
      if (categories) patch.categories = categories;
    }
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

function sameSet<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((item) => b.includes(item));
}

/** Teklif mevcut tercihlerle aynıysa true; böyle bir düğme gösterilmez. */
export function isNoopPatch(patch: PreferencePatch, current: Preferences): boolean {
  if (patch.categories && !sameSet(patch.categories, current.categories)) return false;
  if (patch.maxDistanceM !== undefined && patch.maxDistanceM !== current.maxDistanceM) return false;
  if (
    patch.priceRange &&
    (patch.priceRange[0] !== current.priceRange[0] || patch.priceRange[1] !== current.priceRange[1])
  ) {
    return false;
  }
  return true;
}

/** Saf: yalnızca teklifteki alanları değiştirir, yeni bir tercih nesnesi döner. */
export function applyPreferencePatch(current: Preferences, patch: PreferencePatch): Preferences {
  return {
    categories: [...(patch.categories ?? current.categories)],
    maxDistanceM: patch.maxDistanceM ?? current.maxDistanceM,
    priceRange: [...(patch.priceRange ?? current.priceRange)],
  };
}

/** Düğme altında gösterilecek okunur satırlar: her değişen alan için bir parça. */
export function describePreferencePatch(
  patch: PreferencePatch,
  locale: Locale,
  t: Translate,
): string[] {
  const parts: string[] = [];
  if (patch.maxDistanceM !== undefined) {
    parts.push(t("chatPatchDistance", { distance: formatDistance(patch.maxDistanceM, locale) }));
  }
  if (patch.categories) {
    const names = patch.categories.map((id) => t(categoryMessageKey(id)));
    parts.push(t("chatPatchCategories", { categories: names.join(", ") }));
  }
  if (patch.priceRange) {
    const [low, high] = patch.priceRange;
    const range = low === high ? formatPriceLevel(low) : `${formatPriceLevel(low)}–${formatPriceLevel(high)}`;
    parts.push(t("chatPatchPrice", { range }));
  }
  return parts;
}
