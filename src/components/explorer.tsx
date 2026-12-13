"use client";

import { useEffect, useState } from "react";
import { LocationPanel } from "@/components/location-panel";
import { Map } from "@/components/map/map";
import { useLocationStore } from "@/stores/location-store";

/** Harita ekranı: haritayı, konum takibini ve üzerindeki panelleri bir araya getirir. */
export function Explorer() {
  const [recenterSignal, setRecenterSignal] = useState(0);

  // Sayfa açılınca konumu izlemeye başla, kapanınca bırak.
  useEffect(() => {
    const { startWatching, stopWatching } = useLocationStore.getState();
    startWatching();
    return stopWatching;
  }, []);

  return (
    <div className="relative flex-1">
      <div className="absolute inset-0">
        <Map recenterSignal={recenterSignal} />
      </div>
      <div className="absolute top-4 left-4">
        <LocationPanel onRecenter={() => setRecenterSignal((n) => n + 1)} />
      </div>
    </div>
  );
}
