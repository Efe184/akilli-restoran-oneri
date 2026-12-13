"use client";

import { Crosshair, LoaderCircle, LocateFixed, MapPin, TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/use-t";
import { useLocationStore, type LocationStatus } from "@/stores/location-store";

const ERROR_MESSAGE: Partial<Record<LocationStatus, MessageKey>> = {
  denied: "denied",
  unavailable: "unavailable",
  timeout: "timeout",
  unsupported: "unsupported",
};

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

  return (
    <Card className="w-80 max-w-[calc(100vw-2rem)] shadow-lg" size="sm">
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-start gap-2 text-sm" role="status" aria-live="polite">
          {picking ? (
            <>
              <Crosshair className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <p>{t("pickingHint")}</p>
            </>
          ) : status === "locating" || status === "idle" ? (
            <>
              <LoaderCircle className="mt-0.5 size-4 shrink-0 animate-spin" aria-hidden />
              <p>{t("locating")}</p>
            </>
          ) : status === "ready" ? (
            <>
              <MapPin className="mt-0.5 size-4 shrink-0 text-blue-600" aria-hidden />
              <div>
                <p className="font-medium">
                  {t(source === "manual" ? "locationManual" : "locationGps")}
                </p>
                {accuracy !== null && (
                  <p className="text-muted-foreground">
                    {t("accuracy", { meters: Math.round(accuracy) })}
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
              <p>{errorKey ? t(errorKey) : null}</p>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {picking ? (
            <Button variant="outline" size="sm" onClick={() => setPicking(false)}>
              <X aria-hidden />
              {t("cancel")}
            </Button>
          ) : (
            <>
              {status === "ready" && (
                <Button variant="outline" size="sm" onClick={onRecenter}>
                  <LocateFixed aria-hidden />
                  {t("recenter")}
                </Button>
              )}
              {canRetry && (status !== "ready" || source === "manual") && status !== "locating" && status !== "idle" && (
                <Button variant="outline" size="sm" onClick={startWatching}>
                  <LocateFixed aria-hidden />
                  {t(source === "manual" ? "useMyLocation" : "retry")}
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => setPicking(true)}>
                <Crosshair aria-hidden />
                {t("pickOnMap")}
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
