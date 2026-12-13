import { create } from "zustand";
import { distanceInMeters, type Coordinates } from "@/lib/geo";
import type { ApiError, Place, PlacesResponse } from "@/lib/places/types";

/** Son istek merkezinden bu kadar uzaklaşılınca mekanlar yeniden çekilir. */
export const REFETCH_DISTANCE_M = 100;

/** İstek koordinatı bu kadar ondalığa yuvarlanır (yaklaşık 100 m); önbellek isabetini artırır. */
const COORDINATE_DECIMALS = 3;

/** `error` alanındaki sabit kodlar; API hatalarında sunucunun kendi iletisi yazılır. */
export const NETWORK_ERROR = "network_error";
export const INVALID_RESPONSE_ERROR = "invalid_response";

export type PlacesStatus = "idle" | "loading" | "ready" | "error";

export interface LastFetch {
  center: Coordinates;
  radiusM: number;
}

/** Haritanın götürülmesi istenen konum. `token` aynı konuma tekrar istek gelince de değişir. */
export interface FocusTarget {
  position: Coordinates;
  token: number;
}

interface PlacesState {
  places: Place[];
  status: PlacesStatus;
  error: string | null;
  selectedPlaceId: string | null;
  lastFetch: LastFetch | null;
  focusTarget: FocusTarget | null;
  fetchPlaces: (center: Coordinates, radiusM: number) => Promise<void>;
  selectPlace: (id: string | null) => void;
  /** Arama alanı dışındaki bir mekanı (ör. başka şehirdeki favori) haritada göstermek için. */
  focusPosition: (position: Coordinates) => void;
}

export function shouldRefetch(
  lastFetch: LastFetch | null,
  center: Coordinates,
  radiusM: number,
): boolean {
  if (!lastFetch) return true;
  if (lastFetch.radiusM !== radiusM) return true;
  return distanceInMeters(lastFetch.center, center) > REFETCH_DISTANCE_M;
}

export function roundCoordinate(value: number): number {
  const factor = 10 ** COORDINATE_DECIMALS;
  return Math.round(value * factor) / factor;
}

function isPlacesResponse(body: unknown): body is PlacesResponse {
  return (
    typeof body === "object" &&
    body !== null &&
    Array.isArray((body as { places?: unknown }).places)
  );
}

async function readApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as Partial<ApiError> | null;
    if (body && typeof body.error === "string" && body.error) return body.error;
  } catch {
    // Gövde JSON değilse durum kodu kullanılır.
  }
  return `http_${response.status}`;
}

// İstek kimliği ve denetleyici arayüz durumu değil; depo dışında tutuluyor.
let activeController: AbortController | null = null;
let requestCounter = 0;
let focusCounter = 0;

export const usePlacesStore = create<PlacesState>()((set) => ({
  places: [],
  status: "idle",
  error: null,
  selectedPlaceId: null,
  lastFetch: null,
  focusTarget: null,

  fetchPlaces: async (center, radiusM) => {
    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;
    const requestId = ++requestCounter;
    // İptal edilmiş eski isteğin sonucu, abort'a rağmen yarış sonucu gelirse yok sayılır.
    const isStale = () => requestId !== requestCounter || controller.signal.aborted;

    // Önceki mekanlar yeni sonuç gelene kadar ekranda kalır (liste titremesin).
    set({ status: "loading", error: null });

    const params = new URLSearchParams({
      lat: String(roundCoordinate(center.lat)),
      lon: String(roundCoordinate(center.lon)),
      radius: String(Math.round(radiusM)),
    });

    try {
      const response = await fetch(`/api/places?${params}`, { signal: controller.signal });
      if (isStale()) return;
      if (!response.ok) {
        const message = await readApiError(response);
        if (isStale()) return;
        set({ status: "error", error: message });
        return;
      }
      const body: unknown = await response.json();
      if (isStale()) return;
      if (!isPlacesResponse(body)) {
        set({ status: "error", error: INVALID_RESPONSE_ERROR });
        return;
      }
      // lastFetch gerçek merkezi tutar: yeniden çekme eşiği kullanıcının yürüdüğü mesafeye göre ölçülür.
      set({
        places: body.places,
        status: "ready",
        error: null,
        lastFetch: { center: { ...center }, radiusM },
      });
    } catch {
      if (isStale()) return;
      set({ status: "error", error: NETWORK_ERROR });
    } finally {
      if (activeController === controller) activeController = null;
    }
  },

  selectPlace: (id) => set({ selectedPlaceId: id }),

  focusPosition: (position) => set({ focusTarget: { position: { ...position }, token: ++focusCounter } }),
}));
