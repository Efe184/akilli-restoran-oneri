"use client";

import dynamic from "next/dynamic";
import { useResolvedTheme } from "@/hooks/use-resolved-theme";
import { useT } from "@/i18n/use-t";
import { mapStyleUrl } from "@/lib/map-style";
import type { ScoredPlace } from "@/lib/scoring";

// MapLibre içe aktarıldığı anda tarayıcı nesnelerine (window, WebGL) dokunur;
// bu yüzden harita sunucuda çizilmez, kodu da ayrı bir parça olarak yüklenir.
const MapView = dynamic(() => import("./map-view"), {
  ssr: false,
  loading: () => <MapLoading />,
});

function MapLoading() {
  const t = useT();
  return (
    <div className="flex size-full items-center justify-center bg-muted text-sm text-muted-foreground">
      {t("mapLoading")}
    </div>
  );
}

export function Map({ recenterSignal, ranked }: { recenterSignal: number; ranked: ScoredPlace[] }) {
  const t = useT();
  const theme = useResolvedTheme();
  return (
    <MapView
      userMarkerLabel={t("youAreHere")}
      controlLabels={{ zoomIn: t("mapZoomIn"), zoomOut: t("mapZoomOut"), attribution: t("mapAttribution") }}
      theme={theme}
      styleUrl={mapStyleUrl(theme)}
      recenterSignal={recenterSignal}
      ranked={ranked}
    />
  );
}
