"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type Popup } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { outOfAreaSnapshot } from "@/lib/detail-target";
import type { Coordinates } from "@/lib/geo";
import { isInVisibleArea, NO_INSETS, type MapInsets } from "@/lib/map-viewport";
import { LIBERTY_STYLE_URL } from "@/lib/map-style";
import type { ResolvedTheme } from "@/lib/theme";
import {
  circleCollection,
  placesToFeatureCollection,
  selectedToFeatureCollection,
  snapshotToFeatureCollection,
} from "@/lib/map-features";
import { MAX_LISTED, TOP_COUNT } from "@/lib/recommendations";
import type { ScoredPlace } from "@/lib/scoring";
import { useLocationStore } from "@/stores/location-store";
import { usePlacesStore } from "@/stores/places-store";
import { usePreferencesStore } from "@/stores/preferences-store";
import { useUserDataStore } from "@/stores/user-data-store";
import { needsBasemapPoi } from "./basemap-poi-layers";
import { layerPalette } from "./layer-palette";
import { attachPlaceInteractions, createPopup } from "./map-interactions";
import {
  CLUSTER_MAX_ZOOM,
  EMPTY_OVERLAY,
  setOverlayData,
  setupMapLayers,
  type OverlayData,
  type OverlayKey,
} from "./place-layers";

// Worker dosyası kurulumda public/maplibre altına kopyalanıyor (scripts/copy-maplibre-worker.mjs).
setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

/** Konum bilinmeden önce gösterilen merkez: Eskişehir. */
const DEFAULT_CENTER: Coordinates = { lat: 39.7767, lon: 30.5206 };
const DEFAULT_ZOOM = 12;
const LOCATED_ZOOM = 15;
/** Seçilen mekana gidilirken en az bu yakınlaşma kullanılır; kümeler bu seviyede açılmış olur. */
const SELECTED_ZOOM = CLUSTER_MAX_ZOOM + 1;
/** Seçili mekan görünür alanın kenarına bu kadar yakınsa kamera yine de ortalar. */
const VISIBLE_MARGIN_PX = 48;

function createUserMarkerElement(label: string): HTMLElement {
  const el = document.createElement("div");
  el.className = "relative flex size-6 items-center justify-center";
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", label);
  // Konum noktası her temada mavi kalır; vurgu rengi (turuncu) mekanlara ayrılmıştır.
  el.innerHTML =
    '<span class="absolute inline-flex size-full animate-ping rounded-full bg-location opacity-40"></span>' +
    '<span class="relative inline-flex size-[1.125rem] rounded-full border-[3px] border-white bg-location shadow-float"></span>';
  return el;
}

/** Haritanın kendi denetimlerinin (yakınlaştırma, telif) erişilebilir adları. */
export interface ControlLabels {
  zoomIn: string;
  zoomOut: string;
  attribution: string;
}

/** MapLibre'nin denetim düğmeleri sınıflarıyla bulunur; adlar dil değişince buradan güncellenir. */
const CONTROL_SELECTORS: Record<keyof ControlLabels, string> = {
  zoomIn: ".maplibregl-ctrl-zoom-in",
  zoomOut: ".maplibregl-ctrl-zoom-out",
  attribution: ".maplibregl-ctrl-attrib-button",
};

interface MapViewProps {
  userMarkerLabel: string;
  controlLabels: ControlLabels;
  /** Katman renk setini seçer; stil adresiyle birlikte değişir. */
  theme: ResolvedTheme;
  /** Değeri her değiştiğinde harita kullanıcının konumuna döner. */
  recenterSignal: number;
  /** Listeyle aynı sıralı sonuç. */
  ranked: ScoredPlace[];
  /** Değişince stil çalışma anında değiştirilir; özel katmanlar yeni stile yeniden eklenir. */
  styleUrl?: string;
  /**
   * Haritanın üstündeki panelin kapattığı kenarlar. Kamera hedefleri bu payla, görünür alanın
   * ortasına getirilir.
   */
  insets?: MapInsets;
}

export default function MapView({
  userMarkerLabel,
  controlLabels,
  theme,
  recenterSignal,
  ranked,
  styleUrl = LIBERTY_STYLE_URL,
  insets = NO_INSETS,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const selectedPopupRef = useRef<Popup | null>(null);
  const lastSourceRef = useRef<string | null>(null);
  const appliedStyleRef = useRef(styleUrl);
  // Katmanlar her `style.load`da bu renk setiyle kurulur; tema değişince stilden ÖNCE güncellenir.
  const paletteRef = useRef(layerPalette(theme));
  // Koyu stilde eksik olan ilgi noktası katmanları da her `style.load`da bu bayrağa göre kurulur.
  const basemapPoiRef = useRef(needsBasemapPoi(theme));
  // Her kaynağın son verisi: stil yeniden yüklenince katmanlar bununla kurulur.
  const overlayRef = useRef<OverlayData>(EMPTY_OVERLAY);
  // Haritadan seçilen mekan için kamera oynatılmaz (zaten gözümüzün önünde).
  const mapSelectionRef = useRef<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  // Kamera hareketleri her zaman panelin o anki payını kullanır; etkiler bu ref'i okur.
  const insetsRef = useRef(insets);

  const position = useLocationStore((s) => s.position);
  const accuracy = useLocationStore((s) => s.accuracy);
  const source = useLocationStore((s) => s.source);
  const picking = useLocationStore((s) => s.picking);
  const maxDistanceM = usePreferencesStore((s) => s.maxDistanceM);
  const selectedId = usePlacesStore((s) => s.selectedPlaceId);
  const focusTarget = usePlacesStore((s) => s.focusTarget);
  const favorites = useUserDataStore((s) => s.favorites);
  const ratings = useUserDataStore((s) => s.ratings);

  const listed = useMemo(() => ranked.slice(0, MAX_LISTED), [ranked]);
  const selectedPlace = useMemo(
    () => listed.find((scored) => scored.place.id === selectedId)?.place ?? null,
    [listed, selectedId],
  );
  // Arama alanı dışındaki favori açıkken o konum ayrıca işaretlenir ve adı gösterilir.
  const outOfArea = useMemo(
    () => outOfAreaSnapshot(selectedId, listed, { favorites, ratings }),
    [selectedId, listed, favorites, ratings],
  );

  // Haritayı bir kez kur, bileşen kaldırılınca temizle.
  useEffect(() => {
    if (!containerRef.current) return;

    const map = new MapLibreMap({
      container: containerRef.current,
      style: appliedStyleRef.current,
      center: [DEFAULT_CENTER.lon, DEFAULT_CENTER.lat],
      zoom: DEFAULT_ZOOM,
    });
    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: false }), "bottom-right");

    // `load` yalnızca ilk yüklemede çalışır; stil değişimlerini `style.load` yakalar.
    map.on("style.load", () => {
      setupMapLayers(map, overlayRef.current, paletteRef.current, { basemapPoi: basemapPoiRef.current });
      setLoaded(true);
    });

    const detach = attachPlaceInteractions(map, {
      getPadding: () => insetsRef.current,
      onPlaceClick: (id) => {
        mapSelectionRef.current = id;
        usePlacesStore.getState().selectPlace(id);
      },
    });

    return () => {
      detach();
      selectedPopupRef.current?.remove();
      selectedPopupRef.current = null;
      markerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, []);

  // Kamera etkilerinden ÖNCE tanımlı: aynı çizimde gelen yeni pay, hareketlerde hemen kullanılır.
  useEffect(() => {
    insetsRef.current = insets;
  }, [insets]);

  // Stil adresi değişince stili değiştir; katmanları `style.load` yeniden kurar.
  useEffect(() => {
    paletteRef.current = layerPalette(theme);
    basemapPoiRef.current = needsBasemapPoi(theme);
    const map = mapRef.current;
    if (!map || appliedStyleRef.current === styleUrl) return;
    appliedStyleRef.current = styleUrl;
    map.setStyle(styleUrl, { diff: false });
  }, [styleUrl, theme]);

  // Denetim düğmeleri MapLibre'nin kendi İngilizce adlarıyla gelir; geçerli dile çevrilir.
  const { zoomIn, zoomOut, attribution } = controlLabels;
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const labels: ControlLabels = { zoomIn, zoomOut, attribution };
    for (const key of Object.keys(labels) as (keyof ControlLabels)[]) {
      const button = container.querySelector(CONTROL_SELECTORS[key]);
      button?.setAttribute("title", labels[key]);
      button?.setAttribute("aria-label", labels[key]);
    }
  }, [zoomIn, zoomOut, attribution]);

  const pushOverlay = useCallback((key: OverlayKey, data: GeoJSON.FeatureCollection) => {
    overlayRef.current = { ...overlayRef.current, [key]: data };
    const map = mapRef.current;
    if (map) setOverlayData(map, key, data);
  }, []);

  const placesData = useMemo(() => placesToFeatureCollection(listed, TOP_COUNT), [listed]);
  const selectedData = useMemo(
    () =>
      outOfArea
        ? snapshotToFeatureCollection(outOfArea)
        : selectedToFeatureCollection(listed, selectedId, TOP_COUNT),
    [outOfArea, listed, selectedId],
  );
  const radiusData = useMemo(() => circleCollection(position, maxDistanceM), [position, maxDistanceM]);
  const accuracyData = useMemo(() => circleCollection(position, accuracy), [position, accuracy]);

  useEffect(() => pushOverlay("places", placesData), [pushOverlay, placesData]);
  useEffect(() => pushOverlay("selected", selectedData), [pushOverlay, selectedData]);
  useEffect(() => pushOverlay("radius", radiusData), [pushOverlay, radiusData]);
  useEffect(() => pushOverlay("accuracy", accuracyData), [pushOverlay, accuracyData]);

  // Konum değiştikçe işaretçiyi taşı; ilk konumda ya da kaynak değişince kamerayı götür.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;

    if (!position) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    const lngLat: [number, number] = [position.lon, position.lat];
    if (markerRef.current) {
      markerRef.current.setLngLat(lngLat);
      markerRef.current.getElement().setAttribute("aria-label", userMarkerLabel);
    } else {
      markerRef.current = new Marker({ element: createUserMarkerElement(userMarkerLabel) })
        .setLngLat(lngLat)
        .addTo(map);
    }

    // Kamerayı yalnızca konum ilk geldiğinde ya da kaynağı değiştiğinde taşı;
    // sonraki GPS güncellemeleri kullanıcının kaydırdığı haritayı geri çekmesin.
    if (lastSourceRef.current !== source) {
      lastSourceRef.current = source;
      map.flyTo({ center: lngLat, zoom: Math.max(map.getZoom(), LOCATED_ZOOM), padding: insetsRef.current });
    }
  }, [loaded, position, source, userMarkerLabel]);

  // "Konumuma git" isteği.
  useEffect(() => {
    const map = mapRef.current;
    const current = useLocationStore.getState().position;
    if (!map || !current || recenterSignal === 0) return;
    map.flyTo({
      center: [current.lon, current.lat],
      zoom: Math.max(map.getZoom(), LOCATED_ZOOM),
      padding: insetsRef.current,
    });
  }, [recenterSignal]);

  // Seçili mekanın adı kalıcı açılır kutuda görünür.
  const popupPlace = selectedPlace ?? outOfArea;
  const selectedLat = popupPlace?.position.lat;
  const selectedLon = popupPlace?.position.lon;
  const selectedName = popupPlace?.name;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    if (selectedLat === undefined || selectedLon === undefined || selectedName === undefined) {
      selectedPopupRef.current?.remove();
      return;
    }
    selectedPopupRef.current ??= createPopup();
    selectedPopupRef.current.setLngLat([selectedLon, selectedLat]).setText(selectedName).addTo(map);
  }, [loaded, selectedLat, selectedLon, selectedName]);

  // Listeden seçilen mekana git; zaten görünür ve kümesiz seviyedeyse kamerayı oynatma.
  const selectedKey = selectedPlace?.id ?? null;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded || selectedKey === null || selectedLat === undefined || selectedLon === undefined) return;
    const fromMap = mapSelectionRef.current === selectedKey;
    mapSelectionRef.current = null;

    const target: [number, number] = [selectedLon, selectedLat];
    // "Görünür" panelin kapatmadığı bölgedir: kanvasta olup panelin altında kalan mekana da gidilir.
    const canvas = map.getCanvas();
    const size = { width: canvas.clientWidth, height: canvas.clientHeight };
    const visible = isInVisibleArea(map.project(target), size, insetsRef.current, VISIBLE_MARGIN_PX);
    // Haritadan seçilen mekan zaten gözümüzün önünde; yalnızca yükselen alt panelin altında kaldıysa gidilir.
    if (fromMap) {
      if (!visible) map.easeTo({ center: target, padding: insetsRef.current });
      return;
    }
    if (visible && map.getZoom() >= SELECTED_ZOOM) return;
    map.flyTo({ center: target, zoom: Math.max(map.getZoom(), SELECTED_ZOOM), padding: insetsRef.current });
  }, [loaded, selectedKey, selectedLat, selectedLon]);

  // Arama alanı dışındaki bir favori seçilince (örn. başka şehirdeki) kamera oraya gider.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded || !focusTarget) return;
    const { lat, lon } = focusTarget.position;
    map.flyTo({ center: [lon, lat], zoom: Math.max(map.getZoom(), SELECTED_ZOOM), padding: insetsRef.current });
  }, [loaded, focusTarget]);

  // Seçim modunda imleç artı işaretine döner; tıklamayı attachPlaceInteractions işler.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    const canvas = map.getCanvas();
    canvas.style.cursor = picking ? "crosshair" : "";
  }, [loaded, picking]);

  return <div ref={containerRef} className="size-full" />;
}
