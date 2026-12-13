"use client";

import { MotionConfig } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DisplaySettings } from "@/components/display-settings";
import { LocationPanel } from "@/components/location-panel";
import { Map } from "@/components/map/map";
import { BottomSheet } from "@/components/panel/bottom-sheet";
import { FloatingPanel } from "@/components/panel/floating-panel";
import { useElementBox } from "@/hooks/use-element-box";
import { DESKTOP_QUERY, useMediaQuery } from "@/hooks/use-media-query";
import { usePlacesSync } from "@/hooks/use-places-sync";
import { useRankedPlaces } from "@/hooks/use-ranked-places";
import { useViewportMetrics } from "@/hooks/use-viewport-metrics";
import type { MapInsets } from "@/lib/map-viewport";
import { computeSnapHeights, type SnapId } from "@/lib/sheet-snaps";
import { useLocationStore } from "@/stores/location-store";
import { usePlacesStore } from "@/stores/places-store";

/** Alt panelin küçük duruşu: tutamak (2,75rem) + sekmeler (2,75rem) + alt boşluk (0,5rem). */
const PEEK_REM = 6;
/** Tam duruşta üstte açık kalan şerit: konum kartı orada görünür kalır. */
const TOP_GAP_REM = 5;

/**
 * Ana ekran: harita tam ekran; panel, konum kartı ve görünüm ayarları onun üstünde yüzer.
 * Panelin kapattığı kenar harita payı (insets) olarak iletilir ki kamera hedefleri görünür alanın
 * ortasına gelsin.
 */
export function Explorer() {
  const [recenterSignal, setRecenterSignal] = useState(0);
  const ranked = useRankedPlaces();
  usePlacesSync();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const viewport = useViewportMetrics();
  const mainRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const panelBox = useElementBox(panelRef, isDesktop);

  const [snap, setSnap] = useState<SnapId>("half");
  const selectedId = usePlacesStore((s) => s.selectedPlaceId);
  const [seenSelectedId, setSeenSelectedId] = useState(selectedId);
  // Mekan seçilince (haritadan, listeden ya da favoriden) detay görünsün diye panel en az yarım
  // duruşa gelir. Çizim sırasında ayarlanır: kamera aynı çizimde yeni payla hareket eder.
  if (selectedId !== seenSelectedId) {
    setSeenSelectedId(selectedId);
    if (selectedId !== null && snap === "peek") setSnap("half");
  }

  // Sayfa açılınca konumu izlemeye başla, kapanınca bırak.
  useEffect(() => {
    const { startWatching, stopWatching } = useLocationStore.getState();
    startWatching();
    return stopWatching;
  }, []);

  const heights = useMemo(
    () =>
      computeSnapHeights({
        viewportHeight: viewport.height,
        peekHeight: PEEK_REM * viewport.rem,
        topGap: TOP_GAP_REM * viewport.rem,
      }),
    [viewport.height, viewport.rem],
  );

  // Tam duruşta harita zaten neredeyse görünmez; kamera payı yarım duruşla sınırlanır.
  const insets = useMemo<MapInsets>(
    () =>
      isDesktop
        ? { top: 0, right: 0, bottom: 0, left: Math.round(panelBox.right) }
        : { top: 0, right: 0, bottom: Math.min(heights[snap], heights.half), left: 0 },
    [isDesktop, panelBox.right, heights, snap],
  );

  // Harita denetimleri (telif) alt panelin üstünde kalsın: değişken her karede doğrudan yazılır.
  const halfHeight = heights.half;
  const writeMapInset = useCallback(
    (height: number) => {
      const clamped = Math.max(0, Math.min(height, halfHeight));
      mainRef.current?.style.setProperty("--map-inset-bottom", `${Math.round(clamped)}px`);
    },
    [halfHeight],
  );
  useEffect(() => {
    if (isDesktop) mainRef.current?.style.setProperty("--map-inset-bottom", "0px");
  }, [isDesktop]);

  return (
    // Hareket azaltılmışsa Motion konum/ölçek animasyonlarını atlar, saydamlığı korur.
    <MotionConfig reducedMotion="user">
      <main ref={mainRef} className="relative h-dvh w-full overflow-clip">
        {/* Ayrı yığın bağlamı: MapLibre denetimlerinin z-index'i yüzen panellerin üstüne çıkmasın. */}
        <div className="absolute inset-0 isolate">
          <Map recenterSignal={recenterSignal} ranked={ranked} insets={insets} />
        </div>

        {/* Konum kartı haritanın görünür alanının sol üstünde; masaüstünde panelin hemen sağında. */}
        <div className="pointer-events-none absolute top-(--gutter) right-[calc(var(--gutter)+3.75rem)] left-(--gutter) md:right-auto md:left-[calc(2*var(--gutter)+var(--panel-width))] [&>*]:pointer-events-auto">
          <LocationPanel onRecenter={() => setRecenterSignal((n) => n + 1)} />
        </div>

        <div className="absolute top-(--gutter) right-(--gutter)">
          <DisplaySettings />
        </div>

        {/* Panel en üstte çizilir: alt panel tam duruşta yüzen denetimlerin üstüne çıkar. */}
        {isDesktop ? (
          <FloatingPanel ref={panelRef} ranked={ranked} />
        ) : (
          <BottomSheet
            ref={panelRef}
            ranked={ranked}
            snap={snap}
            heights={heights}
            viewportHeight={viewport.height}
            onSnapChange={setSnap}
            onLiveHeight={writeMapInset}
          />
        )}
      </main>
    </MotionConfig>
  );
}
