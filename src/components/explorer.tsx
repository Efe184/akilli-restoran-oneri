"use client";

import { useEffect, useState } from "react";
import { LocationPanel } from "@/components/location-panel";
import { Map } from "@/components/map/map";
import { SidePanel } from "@/components/side-panel";
import { usePlacesSync } from "@/hooks/use-places-sync";
import { useRankedPlaces } from "@/hooks/use-ranked-places";
import { useLocationStore } from "@/stores/location-store";

/** Ana ekran: konum takibi, veri bağlantısı, sol panel ve harita. */
export function Explorer() {
  const [recenterSignal, setRecenterSignal] = useState(0);
  const ranked = useRankedPlaces();
  usePlacesSync();

  // Sayfa açılınca konumu izlemeye başla, kapanınca bırak.
  useEffect(() => {
    const { startWatching, stopWatching } = useLocationStore.getState();
    startWatching();
    return stopWatching;
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside className="order-2 flex min-h-0 flex-1 flex-col border-t md:order-1 md:w-[390px] md:flex-none md:border-t-0 md:border-r">
        <SidePanel ranked={ranked} />
      </aside>
      <div className="relative order-1 h-[45%] shrink-0 md:order-2 md:h-auto md:flex-1 md:shrink">
        <div className="absolute inset-0">
          <Map recenterSignal={recenterSignal} ranked={ranked} />
        </div>
        <div className="absolute top-4 left-4">
          <LocationPanel onRecenter={() => setRecenterSignal((n) => n + 1)} />
        </div>
      </div>
    </div>
  );
}
