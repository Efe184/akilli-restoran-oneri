"use client";

import { Crosshair, LoaderCircle, LocateFixed, MapPin, TriangleAlert, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/use-t";
import { cn } from "@/lib/utils";
import { useLocationStore, type LocationStatus } from "@/stores/location-store";

const ERROR_MESSAGE: Partial<Record<LocationStatus, MessageKey>> = {
  denied: "denied",
  unavailable: "unavailable",
  timeout: "timeout",
  unsupported: "unsupported",
};

/** Hapın solundaki yuvarlak simge; konum mavisi yalnızca konum bulunmuşken kullanılır. */
function StatusIcon({ tone, children }: { tone: "location" | "accent" | "neutral" | "error"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full [&_svg]:size-4",
        tone === "location" && "bg-location text-white",
        tone === "accent" && "bg-tint text-tint-foreground",
        tone === "neutral" && "bg-fill text-foreground/70",
        tone === "error" && "bg-destructive/10 text-destructive",
      )}
    >
      {children}
    </span>
  );
}

/** Haritanın üstünde yüzen konum kartı: durum, "konumuma git", "konumumu kullan" ve "haritadan seç". */
export function LocationPanel({ onRecenter }: { onRecenter: () => void }) {
  const t = useT();
  const status = useLocationStore((s) => s.status);
  const source = useLocationStore((s) => s.source);
  const accuracy = useLocationStore((s) => s.accuracy);
  const picking = useLocationStore((s) => s.picking);
  const startWatching = useLocationStore((s) => s.startWatching);
  const setPicking = useLocationStore((s) => s.setPicking);

  const errorKey = ERROR_MESSAGE[status];
  const canRetry = status !== "unsupported";
  const isError = errorKey !== undefined && !picking;

  return (
    <div
      className={cn(
        "material-regular materialize flex w-fit max-w-full items-center gap-2 rounded-card p-1.5 pl-2",
        isError && "flex-wrap md:max-w-80",
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5 pr-1" role="status" aria-live="polite">
        {picking ? (
          <>
            <StatusIcon tone="accent">
              <Crosshair aria-hidden />
            </StatusIcon>
            <p className="text-footnote font-medium">{t("pickingHint")}</p>
          </>
        ) : status === "locating" || status === "idle" ? (
          <>
            <StatusIcon tone="neutral">
              <LoaderCircle className="animate-spin" aria-hidden />
            </StatusIcon>
            <p className="text-footnote font-medium">{t("locating")}</p>
          </>
        ) : status === "ready" ? (
          <>
            <StatusIcon tone="location">
              <MapPin aria-hidden />
            </StatusIcon>
            <div className="min-w-0">
              <p className="truncate text-footnote font-semibold">
                {t(source === "manual" ? "locationManual" : "locationGps")}
              </p>
              {accuracy !== null && (
                <p className="hidden truncate text-caption text-muted-foreground md:block">
                  {t("accuracy", { meters: Math.round(accuracy) })}
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            <StatusIcon tone="error">
              <TriangleAlert aria-hidden />
            </StatusIcon>
            <p className="text-footnote">{errorKey ? t(errorKey) : null}</p>
          </>
        )}
      </div>

      <div className={cn("flex shrink-0 gap-1", isError && "w-full justify-end")}>
        {picking ? (
          <Button variant="outline" size="sm" onClick={() => setPicking(false)} className="max-md:size-11 max-md:px-0">
            <X aria-hidden />
            <span className="max-md:sr-only">{t("cancel")}</span>
          </Button>
        ) : (
          <>
            {status === "ready" && (
              <Button variant="tinted" size="sm" onClick={onRecenter} className="max-md:size-11 max-md:px-0">
                <LocateFixed aria-hidden />
                <span className="max-md:sr-only">{t("recenter")}</span>
              </Button>
            )}
            {canRetry && (status !== "ready" || source === "manual") && status !== "locating" && status !== "idle" && (
              <Button variant="tinted" size="sm" onClick={startWatching} className="max-md:size-11 max-md:px-0">
                <LocateFixed aria-hidden />
                <span className="max-md:sr-only">{t(source === "manual" ? "useMyLocation" : "retry")}</span>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setPicking(true)} className="max-md:size-11 max-md:px-0">
              <Crosshair aria-hidden />
              <span className="max-md:sr-only">{t("pickOnMap")}</span>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
