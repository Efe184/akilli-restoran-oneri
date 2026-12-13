"use client";

import { ChevronLeft } from "lucide-react";
import { useEffect, useRef } from "react";
import { FavoriteButton } from "@/components/favorite-button";
import { ScoreBadge } from "@/components/recommendations/score-badge";
import { Button } from "@/components/ui/button";
import { placeLabelKeys } from "@/i18n/keys";
import type { MessageKey } from "@/i18n/messages";
import { useLocale, useT } from "@/i18n/use-t";
import type { DetailTarget } from "@/lib/detail-target";
import { formatDistance, formatPriceLevel } from "@/lib/format";
import type { Place } from "@/lib/places/types";
import { snapshotToPlace } from "@/lib/snapshot-place";
import { PlaceInfo } from "./place-info";
import { ScoreBreakdown } from "./score-breakdown";
import { UserRating } from "./user-rating";

interface PlaceDetailProps {
  target: DetailTarget;
  onBack: () => void;
  /** Geri düğmesinin metni: listeye ya da (asistandan gelindiyse) sohbete dönüş. */
  backLabel?: MessageKey;
}

/** Seçili mekanın ayrıntıları. Anlık görüntüden açılınca puan dökümü yerine bir not gösterilir. */
export function PlaceDetail({ target, onBack, backLabel = "detailBack" }: PlaceDetailProps) {
  const t = useT();
  const locale = useLocale();
  const backRef = useRef<HTMLButtonElement>(null);
  const scored = target.kind === "scored" ? target.scored : null;
  const place: Place = target.kind === "scored" ? target.scored.place : snapshotToPlace(target.snapshot);

  // Detay açılınca odak "Listeye dön"e gider; panel de en üste kayar.
  const placeId = place.id;
  useEffect(() => {
    backRef.current?.focus({ preventScroll: true });
  }, [placeId]);

  const labels = placeLabelKeys(place.kind, place.categories).map((key) => t(key));

  return (
    <article aria-label={t("detailLabel")} className="flex flex-col gap-6 px-(--inset) pt-2">
      <Button
        ref={backRef}
        type="button"
        variant="ghost"
        size="sm"
        onClick={onBack}
        className="-ml-2.5 self-start pl-1 text-primary hover:text-primary"
      >
        <ChevronLeft className="size-5" aria-hidden />
        {t(backLabel)}
      </Button>

      <header className="-mt-3 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-title break-words">{place.name}</h2>
            <p className="mt-1 text-subhead text-muted-foreground">{labels.join(" · ")}</p>
          </div>
          {scored && <ScoreBadge score={scored.score} label={t("scoreBadge", { score: scored.score })} />}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <FavoriteButton place={place} showText />
          {scored && (
            <p className="flex flex-wrap items-center gap-x-3 text-subhead">
              <span>
                <span className="text-muted-foreground">{t("detailDistance")}: </span>
                <span className="font-semibold tabular-nums">{formatDistance(scored.distanceM, locale)}</span>
              </span>
              <span aria-label={t("priceLevelLabel", { level: scored.price })}>
                <span className="font-semibold">{formatPriceLevel(scored.price)}</span>
                {scored.priceIsEstimated && (
                  <span className="ml-1 text-muted-foreground italic">({t("priceEstimated")})</span>
                )}
              </span>
            </p>
          )}
        </div>
      </header>

      <PlaceInfo
        id={place.id}
        address={place.address}
        position={place.position}
        openingHours={place.openingHours}
        phone={place.phone}
        website={place.website}
      />

      {scored ? (
        <ScoreBreakdown scored={scored} />
      ) : (
        <p role="status" className="rounded-card bg-fill p-3 text-footnote text-muted-foreground">
          {t("detailOutsideArea")}
        </p>
      )}

      <UserRating place={place} estimatedPrice={scored ? scored.place.estimatedPrice : null} />
    </article>
  );
}
