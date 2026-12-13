"use client";

import { useEffect, useRef, useState } from "react";
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { circleRing, type Coordinates } from "@/lib/geo";
import { useLocationStore } from "@/stores/location-store";

// Worker dosyası kurulumda public/maplibre altına kopyalanıyor (scripts/copy-maplibre-worker.mjs).
setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
/** Konum bilinmeden önce gösterilen merkez: Eskişehir. */
const DEFAULT_CENTER: Coordinates = { lat: 39.7767, lon: 30.5206 };
const DEFAULT_ZOOM = 12;
const LOCATED_ZOOM = 15;
const ACCURACY_SOURCE = "user-accuracy";

const EMPTY_COLLECTION: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

function accuracyFeature(center: Coordinates, radiusM: number): GeoJSON.Feature {
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Polygon", coordinates: [circleRing(center, radiusM)] },
  };
}

function createUserMarkerElement(label: string): HTMLElement {
  const el = document.createElement("div");
  el.className = "relative flex size-5 items-center justify-center";
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", label);
  el.innerHTML =
    '<span class="absolute inline-flex size-full animate-ping rounded-full bg-blue-500 opacity-60"></span>' +
    '<span class="relative inline-flex size-4 rounded-full border-2 border-white bg-blue-600 shadow-md"></span>';
  return el;
}

interface MapViewProps {
  userMarkerLabel: string;
  /** Değeri her değiştiğinde harita kullanıcının konumuna döner. */
  recenterSignal: number;
}

export default function MapView({ userMarkerLabel, recenterSignal }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const lastSourceRef = useRef<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const position = useLocationStore((s) => s.position);
  const accuracy = useLocationStore((s) => s.accuracy);
  const source = useLocationStore((s) => s.source);
  const picking = useLocationStore((s) => s.picking);

  // Haritayı bir kez kur, bileşen kaldırılınca temizle.
  useEffect(() => {
    if (!containerRef.current) return;

    const map = new MapLibreMap({
      container: containerRef.current,
      style: MAP_STYLE,
      center: [DEFAULT_CENTER.lon, DEFAULT_CENTER.lat],
      zoom: DEFAULT_ZOOM,
    });
    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: false }), "bottom-right");

    map.on("load", () => {
      map.addSource(ACCURACY_SOURCE, { type: "geojson", data: EMPTY_COLLECTION });
      map.addLayer({
        id: "user-accuracy-fill",
        type: "fill",
        source: ACCURACY_SOURCE,
        paint: { "fill-color": "#2563eb", "fill-opacity": 0.12 },
      });
      map.addLayer({
        id: "user-accuracy-line",
        type: "line",
        source: ACCURACY_SOURCE,
        paint: { "line-color": "#2563eb", "line-opacity": 0.5, "line-width": 1 },
      });
      setLoaded(true);
    });

    return () => {
      markerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, []);

  // Konum değiştikçe işaretçiyi ve doğruluk çemberini güncelle.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;

    const accuracySource = map.getSource<GeoJSONSource>(ACCURACY_SOURCE);

    if (!position) {
      markerRef.current?.remove();
      markerRef.current = null;
      accuracySource?.setData(EMPTY_COLLECTION);
      return;
    }

    const lngLat: [number, number] = [position.lon, position.lat];
    if (markerRef.current) {
      markerRef.current.setLngLat(lngLat);
    } else {
      markerRef.current = new Marker({ element: createUserMarkerElement(userMarkerLabel) })
        .setLngLat(lngLat)
        .addTo(map);
    }

    accuracySource?.setData(accuracy ? accuracyFeature(position, accuracy) : EMPTY_COLLECTION);

    // Kamerayı yalnızca konum ilk geldiğinde ya da kaynağı değiştiğinde taşı;
    // sonraki GPS güncellemeleri kullanıcının kaydırdığı haritayı geri çekmesin.
    if (lastSourceRef.current !== source) {
      lastSourceRef.current = source;
      map.flyTo({ center: lngLat, zoom: Math.max(map.getZoom(), LOCATED_ZOOM) });
    }
  }, [loaded, position, accuracy, source, userMarkerLabel]);

  // "Konumuma git" isteği.
  useEffect(() => {
    const map = mapRef.current;
    const current = useLocationStore.getState().position;
    if (!map || !current || recenterSignal === 0) return;
    map.flyTo({ center: [current.lon, current.lat], zoom: Math.max(map.getZoom(), LOCATED_ZOOM) });
  }, [recenterSignal]);

  // Seçim modunda haritaya tıklamak konumu elle belirler.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded || !picking) return;

    const canvas = map.getCanvas();
    canvas.style.cursor = "crosshair";
    const handleClick = (event: { lngLat: { lat: number; lng: number } }) => {
      useLocationStore.getState().setManualPosition({ lat: event.lngLat.lat, lon: event.lngLat.lng });
    };
    map.once("click", handleClick);

    return () => {
      canvas.style.cursor = "";
      map.off("click", handleClick);
    };
  }, [loaded, picking]);

  return <div ref={containerRef} className="size-full" />;
}
