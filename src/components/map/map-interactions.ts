import { Popup, type GeoJSONSource, type Map as MapLibreMap, type MapGeoJSONFeature } from "maplibre-gl";
import type { MapInsets } from "@/lib/map-viewport";
import { useLocationStore } from "@/stores/location-store";
import { usePlacesStore } from "@/stores/places-store";
import { LAYER, SOURCE } from "./place-layers";

export const POPUP_CLASS = "place-popup";
// Ad kutusu oksuz bir hap; noktanın hemen üstünde, onu kapatmadan durur.
const POPUP_OFFSET = 16;

export function createPopup(): Popup {
  return new Popup({ closeButton: false, closeOnClick: false, focusAfterOpen: false, className: POPUP_CLASS, offset: POPUP_OFFSET });
}

function pointCoordinates(feature: MapGeoJSONFeature): [number, number] | null {
  return feature.geometry.type === "Point" ? [feature.geometry.coordinates[0], feature.geometry.coordinates[1]] : null;
}

/** İmlecin altındaki küme ya da mekan; katmanlar (henüz) yoksa undefined. */
function featureAt(map: MapLibreMap, point: { x: number; y: number }): MapGeoJSONFeature | undefined {
  const layers = [LAYER.clusters, LAYER.points].filter((id) => map.getLayer(id));
  if (layers.length === 0) return undefined;
  return map.queryRenderedFeatures([point.x, point.y], { layers })[0];
}

interface InteractionOptions {
  /** Haritadan yapılan mekan seçimi; çağıran, listeden seçimle ayırt edebilsin diye ayrı bildirilir. */
  onPlaceClick: (id: string) => void;
  /** Panelin kapattığı kenarlar; küme açılırken hedef görünür alanın ortasına gelsin diye. */
  getPadding: () => MapInsets;
}

/**
 * Tıklama ve imleç davranışları. Dinleyiciler katmana değil haritaya bağlanır: stil değişince
 * katmanlar silinse de dinleyiciler yerinde kalır. "Haritadan seç" modunda tıklama her zaman konumu
 * belirler; mekan ve küme tıklamaları o modda yok sayılır.
 */
export function attachPlaceInteractions(map: MapLibreMap, { onPlaceClick, getPadding }: InteractionOptions): () => void {
  const canvas = map.getCanvas();
  const hoverPopup = createPopup();
  let hoveredId: string | null = null;

  const hideHover = () => {
    hoveredId = null;
    hoverPopup.remove();
  };

  const handleClick = (event: { lngLat: { lat: number; lng: number }; point: { x: number; y: number } }) => {
    if (useLocationStore.getState().picking) {
      useLocationStore.getState().setManualPosition({ lat: event.lngLat.lat, lon: event.lngLat.lng });
      return;
    }
    const feature = featureAt(map, event.point);
    if (!feature) return;

    const clusterId: unknown = feature.properties.cluster_id;
    if (typeof clusterId === "number") {
      const center = pointCoordinates(feature);
      const source = map.getSource<GeoJSONSource>(SOURCE.places);
      if (!center || !source) return;
      // Stil değişimi sırasında kaynak kalkarsa söz reddedilir; kümeyi açmak vazgeçilebilir bir iştir.
      source
        .getClusterExpansionZoom(clusterId)
        .then((zoom) => map.easeTo({ center, zoom, padding: getPadding() }))
        .catch(() => undefined);
      return;
    }

    const id: unknown = feature.properties.id;
    if (typeof id === "string") onPlaceClick(id);
  };

  const handleMove = (event: { point: { x: number; y: number } }) => {
    if (useLocationStore.getState().picking) {
      canvas.style.cursor = "crosshair";
      hideHover();
      return;
    }
    const feature = featureAt(map, event.point);
    canvas.style.cursor = feature ? "pointer" : "";

    const id: unknown = feature?.properties.id;
    const coordinates = feature ? pointCoordinates(feature) : null;
    // Seçili mekanın adı zaten kalıcı açılır kutuda; üstüne ikinci bir kutu açılmaz.
    if (typeof id !== "string" || !coordinates || id === usePlacesStore.getState().selectedPlaceId) {
      hideHover();
      return;
    }
    if (id === hoveredId) return;
    hoveredId = id;
    const name: unknown = feature?.properties.name;
    hoverPopup.setLngLat(coordinates).setText(typeof name === "string" ? name : "").addTo(map);
  };

  map.on("click", handleClick);
  map.on("mousemove", handleMove);
  canvas.addEventListener("mouseleave", hideHover);

  return () => {
    map.off("click", handleClick);
    map.off("mousemove", handleMove);
    canvas.removeEventListener("mouseleave", hideHover);
    hoverPopup.remove();
  };
}
