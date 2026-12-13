import type { Coordinates } from "@/lib/geo";
import type { CategoryId, Place, PlaceKind, PriceLevel } from "@/lib/places/types";

export interface PlaceSnapshot {
  id: string;
  name: string;
  kind: PlaceKind;
  categories: CategoryId[];
  position: Coordinates;
  address: string | null;
}

export interface Rating {
  stars: 1 | 2 | 3 | 4 | 5;
  /** Kullanıcının düzeltmesi; tahminin yerine geçer */
  priceLevel?: PriceLevel;
  ratedAt: string;
  place: PlaceSnapshot;
}

export interface Favorite {
  savedAt: string;
  place: PlaceSnapshot;
}

export interface UserData {
  favorites: Record<string, Favorite>;
  ratings: Record<string, Rating>;
}

export function toPlaceSnapshot(place: Place): PlaceSnapshot {
  return {
    id: place.id,
    name: place.name,
    kind: place.kind,
    categories: [...place.categories],
    position: { lat: place.position.lat, lon: place.position.lon },
    address: place.address,
  };
}
