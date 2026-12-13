"use client";

import { LoaderCircle, MapPinOff, SearchX, TriangleAlert, Crosshair } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/use-t";
import type { ListState, PlacesErrorKind } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

const ERROR_MESSAGE: Record<PlacesErrorKind, MessageKey> = {
  network: "stateErrorNetwork",
  server: "stateErrorServer",
  invalid: "stateErrorInvalid",
};

/** Boş, hata ve bekleme durumlarının ortak kalıbı: yuvarlak simge zemini, ortalanmış kısa metin. */
function StateBox({ icon, tone = "neutral", children }: { icon: ReactNode; tone?: "neutral" | "error"; children: ReactNode }) {
  return (
    <div role="status" className="materialize flex flex-col items-center gap-3 px-4 py-10 text-center text-subhead text-muted-foreground">
      <span
        className={cn(
          "flex size-14 items-center justify-center rounded-full [&_svg]:size-6",
          tone === "error" ? "bg-destructive/10 text-destructive" : "bg-fill text-foreground/70",
        )}
      >
        {icon}
      </span>
      {children}
    </div>
  );
}

/** Açılış iskeleti: gerçek satırla aynı ölçüler (sıra, ad, alt satır, etiket, rozet). */
export function LoadingSkeleton() {
  const t = useT();
  return (
    <div role="status" aria-label={t("stateLoading")}>
      <p className="sr-only">{t("stateLoading")}</p>
      <ul aria-hidden className="-mx-2 flex flex-col">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex animate-pulse items-start gap-2.5 py-3 pr-1 pl-2 motion-reduce:animate-none">
            <div className="mt-1 h-3 w-5 rounded-full bg-fill-strong" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-2/3 rounded-full bg-fill-strong" />
              <div className="h-3 w-1/2 rounded-full bg-fill" />
              <div className="h-5 w-1/3 rounded-full bg-fill" />
            </div>
            <div className="size-11 rounded-full bg-fill-strong" />
            <div className="size-9" />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface EmptyStateProps {
  state: Exclude<ListState, "ready" | "loading">;
  errorKind: PlacesErrorKind;
  onRetry: () => void;
}

/** Liste dışındaki durumların her biri ayrı bir metinle gösterilir. */
export function ListMessage({ state, errorKind, onRetry }: EmptyStateProps) {
  const t = useT();
  switch (state) {
    case "waiting_location":
      return (
        <StateBox icon={<LoaderCircle className="animate-spin" aria-hidden />}>
          <p className="max-w-72">{t("stateWaitingLocation")}</p>
        </StateBox>
      );
    case "location_failed":
      return (
        <StateBox icon={<Crosshair aria-hidden />}>
          <p className="max-w-72">{t("stateLocationFailed")}</p>
        </StateBox>
      );
    case "error":
      return (
        <StateBox tone="error" icon={<TriangleAlert aria-hidden />}>
          <p className="max-w-72">{t(ERROR_MESSAGE[errorKind])}</p>
          <Button variant="tinted" onClick={onRetry}>
            {t("retry")}
          </Button>
        </StateBox>
      );
    case "empty_area":
      return (
        <StateBox icon={<MapPinOff aria-hidden />}>
          <p className="max-w-72">{t("stateEmptyArea")}</p>
        </StateBox>
      );
    case "no_match":
      return (
        <StateBox icon={<SearchX aria-hidden />}>
          <p className="max-w-72">{t("stateNoMatch")}</p>
        </StateBox>
      );
  }
}
