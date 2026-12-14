import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { EMPTY_COLLECTION } from "@/lib/map-features";
import { addBasemapPoiLayers } from "./basemap-poi-layers";
import type { LayerPalette } from "./layer-palette";

/**
 * Küme sayısı yazısı için glif yazı tipi. Hem `liberty` hem `dark` stilinin sunduğu tek ortak yazı tipi
 * budur (iki stil JSON'u indirilip `text-font` değerlerine bakılarak seçildi).
 */
const TEXT_FONT = ["Noto Sans Regular"];

/** Bu yakınlaştırma seviyesinden sonra mekanlar kümelenmez. */
export const CLUSTER_MAX_ZOOM = 14;

export const SOURCE = {
  accuracy: "user-accuracy",
  radius: "search-radius",
  places: "places",
  selected: "selected-place",
} as const;

export type OverlayKey = keyof typeof SOURCE;
export type OverlayData = Record<OverlayKey, GeoJSON.FeatureCollection>;

export const LAYER = {
  radiusFill: "search-radius-fill",
  radiusLine: "search-radius-line",
  accuracyFill: "user-accuracy-fill",
  accuracyLine: "user-accuracy-line",
  clusters: "place-clusters",
  clusterCount: "place-cluster-count",
  points: "place-points",
  selectedHalo: "selected-place-halo",
  selectedPoint: "selected-place-point",
} as const;

export const EMPTY_OVERLAY: OverlayData = {
  accuracy: EMPTY_COLLECTION,
  radius: EMPTY_COLLECTION,
  places: EMPTY_COLLECTION,
  selected: EMPTY_COLLECTION,
};

/**
 * Özel kaynak ve katmanların tamamını kurar. Stil değişince (setStyle) bunlar silindiği için
 * HER `style.load` olayında çağrılır; kaynaklar o anki güncel veriyle başlar. Tekrar çağrılması zararsızdır.
 */
export function setupMapLayers(
  map: MapLibreMap,
  data: OverlayData,
  palette: LayerPalette,
  options: { basemapPoi: boolean },
): void {
  if (map.getSource(SOURCE.places)) return;

  // Haritanın ilgi noktaları (yalnızca koyu stilde eksik) bizim katmanlarımızdan önce eklenir:
  // yer adlarının üstünde, mekan noktalarımızın ve çemberlerimizin altında kalır.
  if (options.basemapPoi) addBasemapPoiLayers(map);

  map.addSource(SOURCE.radius, { type: "geojson", data: data.radius });
  map.addSource(SOURCE.accuracy, { type: "geojson", data: data.accuracy });
  map.addSource(SOURCE.places, {
    type: "geojson",
    data: data.places,
    cluster: true,
    clusterMaxZoom: CLUSTER_MAX_ZOOM,
    clusterRadius: 50,
  });
  map.addSource(SOURCE.selected, { type: "geojson", data: data.selected });

  map.addLayer({
    id: LAYER.radiusFill,
    type: "fill",
    source: SOURCE.radius,
    paint: { "fill-color": palette.radius, "fill-opacity": 0.035 },
  });
  map.addLayer({
    id: LAYER.radiusLine,
    type: "line",
    source: SOURCE.radius,
    paint: { "line-color": palette.radius, "line-opacity": 0.75, "line-width": 1.5, "line-dasharray": [3, 2] },
  });
  map.addLayer({
    id: LAYER.accuracyFill,
    type: "fill",
    source: SOURCE.accuracy,
    paint: { "fill-color": palette.accuracy, "fill-opacity": 0.12 },
  });
  map.addLayer({
    id: LAYER.accuracyLine,
    type: "line",
    source: SOURCE.accuracy,
    paint: { "line-color": palette.accuracy, "line-opacity": 0.5, "line-width": 1 },
  });

  map.addLayer({
    id: LAYER.clusters,
    type: "circle",
    source: SOURCE.places,
    filter: ["has", "point_count"],
    paint: {
      "circle-color": ["step", ["get", "point_count"], palette.clusterSmall, 10, palette.clusterMedium, 50, palette.clusterLarge],
      "circle-radius": ["step", ["get", "point_count"], 15, 10, 19, 50, 24],
      "circle-stroke-width": 2,
      "circle-stroke-color": palette.outline,
    },
  });
  map.addLayer({
    id: LAYER.clusterCount,
    type: "symbol",
    source: SOURCE.places,
    filter: ["has", "point_count"],
    layout: {
      "text-field": ["get", "point_count_abbreviated"],
      "text-font": TEXT_FONT,
      "text-size": 12,
      "text-allow-overlap": true,
    },
    paint: { "text-color": palette.clusterText },
  });
  // İlk 10 öneri iri ve canlı, diğerleri küçük ve sönük; yüksek puanlı nokta üstte çizilir.
  map.addLayer({
    id: LAYER.points,
    type: "circle",
    source: SOURCE.places,
    filter: ["!", ["has", "point_count"]],
    layout: { "circle-sort-key": ["get", "score"] },
    paint: {
      "circle-color": ["case", ["get", "top"], palette.topPlace, palette.otherPlace],
      "circle-radius": ["case", ["get", "top"], 9, 5],
      "circle-opacity": ["case", ["get", "top"], 1, 0.8],
      "circle-stroke-width": ["case", ["get", "top"], 2, 1],
      "circle-stroke-color": palette.outline,
    },
  });

  map.addLayer({
    id: LAYER.selectedHalo,
    type: "circle",
    source: SOURCE.selected,
    paint: { "circle-color": palette.selected, "circle-opacity": 0.25, "circle-radius": 18 },
  });
  map.addLayer({
    id: LAYER.selectedPoint,
    type: "circle",
    source: SOURCE.selected,
    paint: {
      "circle-color": palette.selected,
      "circle-radius": 10,
      "circle-stroke-width": 3,
      "circle-stroke-color": palette.outline,
    },
  });
}

/** Tek bir kaynağın verisini günceller; stil henüz yüklenmediyse sessizce geçer (style.load güncel veriyi zaten verir). */
export function setOverlayData(map: MapLibreMap, key: OverlayKey, data: GeoJSON.FeatureCollection): void {
  map.getSource<GeoJSONSource>(SOURCE[key])?.setData(data);
}
