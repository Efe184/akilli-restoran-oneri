"use client";

import { Star, X } from "lucide-react";
import { FavoriteButton } from "@/components/favorite-button";
import { Button } from "@/components/ui/button";
import { placeLabelKeys } from "@/i18n/keys";
import { useT } from "@/i18n/use-t";
import type { FavoriteEntry } from "@/lib/favorites-list";
import { formatPriceLevel } from "@/lib/format";
import { snapshotToPlace } from "@/lib/snapshot-place";
import { useUserDataStore } from "@/stores/user-data-store";

interface FavoriteRowProps {
  entry: FavoriteEntry;
  onOpen: (entry: FavoriteEntry) => void;
}

/** Tek favori satırı. Eylem düğmeleri ana düğmenin kardeşidir; iç içe düğme olmaz. */
export function FavoriteRow({ entry, onOpen }: FavoriteRowProps) {
  const t = useT();
  const removeRating = useUserDataStore((s) => s.removeRating);
  const { place, stars, priceLevel } = entry;
  const labels = placeLabelKeys(place.kind, place.categories).map((key) => t(key));

  return (
    <li className="flex items-start rounded-card transition-colors duration-150 hover:bg-fill has-[>[data-row]:active]:bg-fill-strong">
      <button
        type="button"
        data-row
        aria-label={t("favoritesOpen", { name: place.name })}
        onClick={() => onOpen(entry)}
        className="flex min-w-0 flex-1 flex-col gap-1 rounded-card py-3 pr-1 pl-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        <span className="truncate text-headline">{place.name}</span>
        <span className="text-footnote text-muted-foreground">{labels.join(" · ")}</span>
        {(stars !== null || priceLevel !== null) && (
          <span className="flex flex-wrap items-center gap-x-3 text-footnote">
            {stars !== null && (
              <span className="flex items-center gap-1" aria-label={t("ratingCurrent", { stars })}>
                <Star className="size-3.5 fill-star text-star-stroke" aria-hidden />
                <span aria-hidden className="font-semibold tabular-nums">{stars} / 5</span>
              </span>
            )}
            {priceLevel !== null && <span>{t("favoritesUserPrice", { price: formatPriceLevel(priceLevel) })}</span>}
          </span>
        )}
      </button>
      <div className="mt-2 mr-1 flex items-center gap-0.5">
        {stars !== null && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full text-muted-foreground"
            aria-label={t("ratingRemoveFor", { name: place.name })}
            onClick={() => removeRating(place.id)}
          >
            <X aria-hidden />
          </Button>
        )}
        <FavoriteButton place={snapshotToPlace(place)} />
      </div>
    </li>
  );
}
