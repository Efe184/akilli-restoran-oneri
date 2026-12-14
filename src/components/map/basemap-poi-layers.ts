import type { AddLayerObject, ExpressionSpecification, Map as MapLibreMap } from "maplibre-gl";
import type { ResolvedTheme } from "@/lib/theme";

/**
 * Haritanın kendi ilgi noktaları (dükkan, cami, durak, AVM…). OpenFreeMap `liberty` stilinde var,
 * `dark` stilinde hiç yok; oysa iki stil aynı vektör karo setini (`openmaptiles`), aynı sprite'ı ve
 * aynı glif sunucusunu kullanıyor. Bu yüzden koyu temada `liberty`'nin dört `poi` katmanı çalışma
 * anında eklenir: süzgeç ve en küçük yakınlaştırma aynı (aynı yoğunluk), renkler koyu zemine göre.
 */

type SymbolLayer = Extract<AddLayerObject, { type: "symbol" }>;

/** İki stilde de aynı adla tanımlı vektör kaynak. */
export const BASEMAP_SOURCE = "openmaptiles";

export const POI_LAYER_IDS = ["poi_r20", "poi_r7", "poi_r1", "poi_transit"] as const;

/** Koyu stilin etiketleri `rgb(101,101,101)` ve yarı saydam siyah halo kullanıyor; ilgi noktaları biraz daha açık. */
export const DARK_POI_COLORS = {
  text: "#8a8a8e",
  transitText: "#7d9cc0",
  halo: "rgba(0,0,0,0.75)",
  /** Simgeler koyu zemin için çizilmemiş, renkli ve SDF değil; biraz geri çekilir. */
  iconOpacity: 0.75,
} as const;

// `liberty` ile aynı ifadeler (stil JSON'undan alındı).
const NAME: ExpressionSpecification = [
  "case",
  ["has", "name:nonlatin"],
  ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
  ["coalesce", ["get", "name_en"], ["get", "name"]],
];
const ICON: ExpressionSpecification = [
  "match",
  ["get", "subclass"],
  ["florist", "furniture"],
  ["get", "subclass"],
  ["get", "class"],
];
const IS_POINT: ExpressionSpecification = ["match", ["geometry-type"], ["MultiPoint", "Point"], true, false];
/** Glif sunucusunda var (`Noto Sans Italic/0-255.pbf` → 200); `liberty` de bunu kullanıyor. */
const FONT = ["Noto Sans Italic"];

function rankLayer(id: string, minzoom: number, rank: ExpressionSpecification[]): SymbolLayer {
  return {
    id,
    type: "symbol",
    source: BASEMAP_SOURCE,
    "source-layer": "poi",
    minzoom,
    filter: ["all", IS_POINT, ...rank],
    layout: {
      "icon-image": ICON,
      "text-anchor": "top",
      "text-field": NAME,
      "text-font": FONT,
      "text-max-width": 9,
      "text-offset": [0, 0.6],
      "text-size": 12,
    },
    paint: {
      "text-color": DARK_POI_COLORS.text,
      "text-halo-blur": 0.5,
      "text-halo-color": DARK_POI_COLORS.halo,
      "text-halo-width": 1,
      "icon-opacity": DARK_POI_COLORS.iconOpacity,
    },
  };
}

/** Koyu tema için dört ilgi noktası katmanı (saf; test edilir). */
export function basemapPoiLayers(): SymbolLayer[] {
  return [
    rankLayer("poi_r20", 17, [[">=", ["get", "rank"], 20]]),
    rankLayer("poi_r7", 16, [
      [">=", ["get", "rank"], 7],
      ["<", ["get", "rank"], 20],
    ]),
    rankLayer("poi_r1", 15, [
      [">=", ["get", "rank"], 1],
      ["<", ["get", "rank"], 7],
    ]),
    {
      id: "poi_transit",
      type: "symbol",
      source: BASEMAP_SOURCE,
      "source-layer": "poi",
      filter: ["match", ["get", "class"], ["airport", "bus", "rail"], true, false],
      layout: {
        "icon-image": ["to-string", ["get", "class"]],
        "icon-size": 0.7,
        "text-anchor": "left",
        "text-field": NAME,
        "text-font": FONT,
        "text-max-width": 9,
        "text-offset": [0.9, 0],
        "text-size": 12,
      },
      paint: {
        "text-color": DARK_POI_COLORS.transitText,
        "text-halo-blur": 0.5,
        "text-halo-color": DARK_POI_COLORS.halo,
        "text-halo-width": 1,
        "icon-opacity": DARK_POI_COLORS.iconOpacity,
      },
    },
  ];
}

/** Açık stil (`liberty`) bu katmanları zaten içerir; yalnızca koyu temada eklenir. */
export function needsBasemapPoi(theme: ResolvedTheme): boolean {
  return theme === "dark";
}

/**
 * `liberty`'de ilgi noktaları su adlarından sonra, yol ve yer adlarından ÖNCE gelir. Sembol çakışmasında
 * üstteki katman önceliklidir; ilgi noktaları en üste konursa yol adlarını bastırır ve açık temadakinden
 * belirgin biçimde yoğun görünür. Bu yüzden koyu stilde ilk yol adı katmanının önüne eklenir.
 */
export const POI_BEFORE_CANDIDATES = ["highway_name_other", "highway_name_motorway", "place_other"] as const;

/** Stilde bulunan ilk aday katman; hiçbiri yoksa `undefined` (katmanlar stilin sonuna eklenir). */
export function poiBeforeId(hasLayer: (id: string) => boolean): string | undefined {
  return POI_BEFORE_CANDIDATES.find((id) => hasLayer(id));
}

/**
 * Katmanları ekler. Bizim katmanlarımızdan ÖNCE çağrılır; böylece bizim mekan noktalarımız, kümeler,
 * çemberler ve seçili vurgu her zaman üstte kalır. Kaynak yoksa ya da katman zaten varsa dokunmaz.
 */
export function addBasemapPoiLayers(map: MapLibreMap): void {
  if (!map.getSource(BASEMAP_SOURCE)) return;
  const before = poiBeforeId((id) => map.getLayer(id) !== undefined);
  for (const layer of basemapPoiLayers()) {
    if (!map.getLayer(layer.id)) map.addLayer(layer, before);
  }
}
