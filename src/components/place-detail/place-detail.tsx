"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useRef } from "react";
import { FavoriteButton } from "@/components/favorite-button";
import { Button } from "@/components/ui/button";
import { categoryMessageKey, kindMessageKey } from "@/i18n/keys";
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
}

/** Seçili mekanın ayrıntıları. Anlık görüntüden açılınca puan dökümü yerine bir not gösterilir. */
export function PlaceDetail({ target, onBack }: PlaceDetailProps) {
  const t = useT();
  const locale = useLocale();
  const backRef = useRef<HTMLButtonElement>(null);
  const scored = target.kind === "scored" ? target.scored : null;
  const place: Place = target.kind === "scored" ? target.scored.place : snapshotToPlace(target.snapshot);

  // Detay açılınca odak "Listeye dön"e gider; panel de en üste kayar.
  const placeId = place.id;
  useEffect(() => {
    backRef.current?.focus();
  }, [placeId]);

  const labels = [t(kindMessageKey(place.kind)), ...place.categories.map((c) => t(categoryMessageKey(c)))];

  return (
    <article aria-label={t("detailLabel")} className="flex flex-col gap-5 p-4">
      <Button ref={backRef} type="button" variant="ghost" size="sm" onClick={onBack} className="-ml-2 self-start">
        <ArrowLeft aria-hidden />
        {t("detailBack")}
      </Button>

      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg leading-tight font-semibold break-words">{place.name}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{labels.join(" · ")}</p>
          {scored && (
            <p className="mt-2 flex flex-wrap items-center gap-x-3 text-xs">
              <span>
                <span className="text-muted-foreground">{t("detailDistance")}: </span>
                {formatDistance(scored.distanceM, locale)}
              </span>
              <span aria-label={t("priceLevelLabel", { level: scored.price })}>
                {formatPriceLevel(scored.price)}
                {scored.priceIsEstimated && (
                  <span className="ml-1 text-muted-foreground italic">({t("priceEstimated")})</span>
                )}
              </span>
            </p>
          )}
        </div>
        <FavoriteButton place={place} showText />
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
        <p role="status" className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          {t("detailOutsideArea")}
        </p>
      )}

      <UserRating place={place} estimatedPrice={scored ? scored.place.estimatedPrice : null} />
    </article>
  );
}
