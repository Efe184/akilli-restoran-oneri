"use client";

import { LoaderCircle, MapPinOff, SearchX, TriangleAlert, Crosshair } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/use-t";
import type { ListState, PlacesErrorKind } from "@/lib/recommendations";

const ERROR_MESSAGE: Record<PlacesErrorKind, MessageKey> = {
  network: "stateErrorNetwork",
  server: "stateErrorServer",
  invalid: "stateErrorInvalid",
};

function StateBox({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 px-4 py-10 text-center text-sm text-muted-foreground">
      {icon}
      {children}
    </div>
  );
}

export function LoadingSkeleton() {
  const t = useT();
  return (
    <div role="status" aria-label={t("stateLoading")}>
      <p className="sr-only">{t("stateLoading")}</p>
      <ul aria-hidden className="flex flex-col gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex animate-pulse items-start gap-3 p-3">
            <div className="h-3 w-5 rounded bg-muted" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-2/3 rounded bg-muted" />
              <div className="h-3 w-1/2 rounded bg-muted" />
              <div className="h-3 w-1/3 rounded bg-muted" />
            </div>
            <div className="size-10 rounded-full bg-muted" />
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
        <StateBox icon={<LoaderCircle className="size-6 animate-spin" aria-hidden />}>
          <p>{t("stateWaitingLocation")}</p>
        </StateBox>
      );
    case "location_failed":
      return (
        <StateBox icon={<Crosshair className="size-6" aria-hidden />}>
          <p>{t("stateLocationFailed")}</p>
        </StateBox>
      );
    case "error":
      return (
        <StateBox icon={<TriangleAlert className="size-6 text-destructive" aria-hidden />}>
          <p>{t(ERROR_MESSAGE[errorKind])}</p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            {t("retry")}
          </Button>
        </StateBox>
      );
    case "empty_area":
      return (
        <StateBox icon={<MapPinOff className="size-6" aria-hidden />}>
          <p>{t("stateEmptyArea")}</p>
        </StateBox>
      );
    case "no_match":
      return (
        <StateBox icon={<SearchX className="size-6" aria-hidden />}>
          <p>{t("stateNoMatch")}</p>
        </StateBox>
      );
  }
}
