import type { Locale } from "@/i18n/messages";
import type { PriceLevel } from "@/lib/places/types";

const INTL_LOCALE: Record<Locale, string> = { tr: "tr-TR", en: "en-US" };

/** 1000 m altı tam metre ("350 m"), üstü tek ondalıklı kilometre ("1,2 km" / "1.2 km"). */
export function formatDistance(meters: number, locale: Locale): string {
  const rounded = Math.round(meters);
  if (rounded < 1000) return `${rounded} m`;
  const km = new Intl.NumberFormat(INTL_LOCALE[locale], {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(meters / 1000);
  return `${km} km`;
}

/** Fiyat seviyesini simgeye çevirir: 2 → "₺₺". */
export function formatPriceLevel(level: PriceLevel): string {
  return "₺".repeat(level);
}
