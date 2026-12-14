import { describe, expect, it } from "vitest";
import { BASEMAP_SOURCE, basemapPoiLayers, needsBasemapPoi, poiBeforeId, POI_LAYER_IDS } from "./basemap-poi-layers";

describe("basemapPoiLayers", () => {
  const layers = basemapPoiLayers();
  const byId = new Map(layers.map((layer) => [layer.id, layer]));

  it("liberty'deki dört ilgi noktası katmanı, aynı kaynak ve kaynak katmanıyla", () => {
    expect(layers.map((l) => l.id)).toEqual([...POI_LAYER_IDS]);
    for (const layer of layers) {
      expect(layer.type).toBe("symbol");
      expect(layer.source).toBe(BASEMAP_SOURCE);
      expect(layer["source-layer"]).toBe("poi");
    }
  });

  it("yoğunluk liberty ile aynı: en küçük yakınlaştırmalar ve sıra (rank) aralıkları", () => {
    expect(byId.get("poi_r1")?.minzoom).toBe(15);
    expect(byId.get("poi_r7")?.minzoom).toBe(16);
    expect(byId.get("poi_r20")?.minzoom).toBe(17);
    expect(byId.get("poi_transit")?.minzoom).toBeUndefined();
    expect(JSON.stringify(byId.get("poi_r7")?.filter)).toContain('[">=",["get","rank"],7]');
    expect(JSON.stringify(byId.get("poi_r7")?.filter)).toContain('["<",["get","rank"],20]');
    expect(JSON.stringify(byId.get("poi_transit")?.filter)).toBe(
      '["match",["get","class"],["airport","bus","rail"],true,false]',
    );
  });

  it("koyu zemine göre renk: açık gri metin, koyu halo; simgeler biraz geri planda", () => {
    for (const layer of layers) {
      const paint = layer.paint ?? {};
      expect(paint["text-halo-color"]).toMatch(/^rgba\(0,0,0,/);
      expect(paint["icon-opacity"]).toBeGreaterThan(0);
      expect(paint["icon-opacity"]).toBeLessThan(1);
      expect(layer.layout?.["text-font"]).toEqual(["Noto Sans Italic"]);
    }
  });
});

describe("needsBasemapPoi", () => {
  it("yalnızca koyu temada eklenir (açık stil bu katmanları zaten içerir)", () => {
    expect(needsBasemapPoi("dark")).toBe(true);
    expect(needsBasemapPoi("light")).toBe(false);
  });
});

describe("poiBeforeId", () => {
  it("liberty'deki gibi yol adlarının altına girer: stilde ilk bulunan yol adı katmanı", () => {
    expect(poiBeforeId((id) => ["highway_name_other", "place_other"].includes(id))).toBe("highway_name_other");
    expect(poiBeforeId((id) => id === "place_other")).toBe("place_other");
  });

  it("aday yoksa stilin sonuna eklenir", () => {
    expect(poiBeforeId(() => false)).toBeUndefined();
  });
});
