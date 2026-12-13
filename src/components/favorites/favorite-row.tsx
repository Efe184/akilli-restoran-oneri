"use client";

import { Star, X } from "lucide-react";
import { FavoriteButton } from "@/components/favorite-button";
import { Button } from "@/components/ui/button";
import { categoryMessageKey, kindMessageKey } from "@/i18n/keys";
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
  const labels = [t(kindMessageKey(place.kind)), ...place.categories.map((c) => t(categoryMessageKey(c)))];

  return (
    <li className="flex items-start rounded-lg border border-transparent transition-colors hover:bg-muted/60">
      <button
        type="button"
        aria-label={t("favoritesOpen", { name: place.name })}
        onClick={() => onOpen(entry)}
        className="flex min-w-0 flex-1 flex-col gap-1 rounded-lg p-3 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className="truncate font-medium">{place.name}</span>
        <span className="text-xs text-muted-foreground">{labels.join(" · ")}</span>
        {(stars !== null || priceLevel !== null) && (
          <span className="flex flex-wrap items-center gap-x-3 text-xs">
            {stars !== null && (
              <span className="flex items-center gap-1" aria-label={t("ratingCurrent", { stars })}>
                <Star className="size-3.5 fill-amber-400 text-amber-500" aria-hidden />
                <span aria-hidden>{stars} / 5</span>
              </span>
            )}
            {priceLevel !== null && <span>{t("favoritesUserPrice", { price: formatPriceLevel(priceLevel) })}</span>}
          </span>
        )}
      </button>
      <div className="mt-2 mr-1 flex items-center">
        {stars !== null && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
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
