import { circleRing, type Coordinates } from "@/lib/geo";
import type { ScoredPlace } from "@/lib/scoring";
import type { PlaceSnapshot } from "@/lib/user-data";

export const EMPTY_COLLECTION: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

/** Merkezi ve yarıçapı (metre) verilen daireyi çokgen özelliği olarak döner. */
export function circleFeature(center: Coordinates, radiusM: number): GeoJSON.Feature {
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Polygon", coordinates: [circleRing(center, radiusM)] },
  };
}

export function circleCollection(center: Coordinates | null, radiusM: number | null): GeoJSON.FeatureCollection {
  if (!center || !radiusM || radiusM <= 0) return EMPTY_COLLECTION;
  return { type: "FeatureCollection", features: [circleFeature(center, radiusM)] };
}

function pointFeature(scored: ScoredPlace, rank: number, topCount: number): GeoJSON.Feature<GeoJSON.Point> {
  const { place, score } = scored;
  return {
    type: "Feature",
    properties: { id: place.id, name: place.name, score, rank, top: rank <= topCount },
    geometry: { type: "Point", coordinates: [place.position.lon, place.position.lat] },
  };
}

/**
 * Sıralı mekanlardan harita kaynağı üretir. `rank` 1'den başlar; ilk `topCount` mekan
 * `top: true` alır ve haritada öne çıkarılır. Liste ile harita aynı diziyi kullanır.
 */
export function placesToFeatureCollection(
  ranked: readonly ScoredPlace[],
  topCount: number,
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: ranked.map((scored, index) => pointFeature(scored, index + 1, topCount)),
  };
}

/** Seçili mekanın ayrıca vurgulanması için tek noktalı kaynak; seçim yoksa boş. */
export function selectedToFeatureCollection(
  ranked: readonly ScoredPlace[],
  selectedId: string | null,
  topCount: number,
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  if (!selectedId) return { type: "FeatureCollection", features: [] };
  const index = ranked.findIndex((scored) => scored.place.id === selectedId);
  if (index === -1) return { type: "FeatureCollection", features: [] };
  return { type: "FeatureCollection", features: [pointFeature(ranked[index], index + 1, topCount)] };
}

/** Arama alanı dışındaki (anlık görüntüden açılan) mekanın vurgu noktası; yoksa boş. */
export function snapshotToFeatureCollection(
  snapshot: Pick<PlaceSnapshot, "id" | "name" | "position"> | null,
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  if (!snapshot) return { type: "FeatureCollection", features: [] };
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: { id: snapshot.id, name: snapshot.name, outOfArea: true },
        geometry: { type: "Point", coordinates: [snapshot.position.lon, snapshot.position.lat] },
      },
    ],
  };
}
