import type { ScoredPlace } from "@/lib/scoring";
import type { LocationStatus } from "@/stores/location-store";
import { INVALID_RESPONSE_ERROR, NETWORK_ERROR, type PlacesStatus } from "@/stores/places-store";

/** "Senin İçin En Uygun Mekanlar" başlığı altındaki mekan sayısı; harita da aynı sayıyı vurgular. */
export const TOP_COUNT = 10;
/** Listede ve haritada gösterilen en fazla mekan; yüzlerce satırı DOM'a basmamak için. */
export const MAX_LISTED = 100;

export function splitRecommendations(ranked: readonly ScoredPlace[]) {
  const listed = ranked.slice(0, MAX_LISTED);
  return { top: listed.slice(0, TOP_COUNT), others: listed.slice(TOP_COUNT) };
}

export type ListState =
  | "waiting_location"
  | "location_failed"
  | "loading"
  | "error"
  | "empty_area"
  | "no_match"
  | "ready";

export interface ListStateInput {
  locationStatus: LocationStatus;
  hasPosition: boolean;
  placesStatus: PlacesStatus;
  /** Depodaki ham mekan sayısı (tercihlerle elenmeden önce). */
  placesCount: number;
  rankedCount: number;
}

const LOCATION_FAILURES: readonly LocationStatus[] = ["denied", "unavailable", "timeout", "unsupported"];

export function deriveListState(input: ListStateInput): ListState {
  const { locationStatus, hasPosition, placesStatus, placesCount, rankedCount } = input;
  if (!hasPosition) {
    return LOCATION_FAILURES.includes(locationStatus) ? "location_failed" : "waiting_location";
  }
  if (placesStatus === "error") return "error";
  if (placesStatus === "idle") return "loading";
  // Yenileme sırasında eski sonuç varsa liste ekranda kalır; yoksa iskelet gösterilir.
  if (placesStatus === "loading") return rankedCount > 0 ? "ready" : "loading";
  if (placesCount === 0) return "empty_area";
  return rankedCount === 0 ? "no_match" : "ready";
}

export type PlacesErrorKind = "network" | "invalid" | "server";

/** Depodaki hata kodunu kullanıcıya gösterilecek hata türüne indirger. */
export function classifyPlacesError(error: string | null): PlacesErrorKind {
  if (error === NETWORK_ERROR) return "network";
  if (error === INVALID_RESPONSE_ERROR) return "invalid";
  return "server";
}
