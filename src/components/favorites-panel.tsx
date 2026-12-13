"use client";

import { Heart } from "lucide-react";
import { useMemo } from "react";
import { FavoriteRow } from "@/components/favorites/favorite-row";
import { useT } from "@/i18n/use-t";
import { mergeFavorites, type FavoriteEntry } from "@/lib/favorites-list";
import type { ScoredPlace } from "@/lib/scoring";
import { usePlacesStore } from "@/stores/places-store";
import { useUserDataStore } from "@/stores/user-data-store";

interface FavoritesPanelProps {
  /** Şu anki sıralı liste: tıklanan favorinin listede olup olmadığını anlamak için. */
  ranked: ScoredPlace[];
  /** Detay Öneriler sekmesinde açıldığı için sekmeyi değiştirmesi istenir. */
  onOpenDetail: () => void;
}

/** Beğenilen ve oylanan mekanlar; kullanıcı verisindeki anlık görüntülerden çizilir, konumdan bağımsızdır. */
export function FavoritesPanel({ ranked, onOpenDetail }: FavoritesPanelProps) {
  const t = useT();
  const favorites = useUserDataStore((s) => s.favorites);
  const ratings = useUserDataStore((s) => s.ratings);
  const selectPlace = usePlacesStore((s) => s.selectPlace);
  const focusPosition = usePlacesStore((s) => s.focusPosition);
  const entries = useMemo(() => mergeFavorites({ favorites, ratings }), [favorites, ratings]);

  const open = (entry: FavoriteEntry) => {
    const { id, position } = entry.place;
    // Listedeki mekanı harita seçimle zaten gösterir; değilse kamera anlık görüntünün konumuna gider.
    if (!ranked.some((scored) => scored.place.id === id)) focusPosition(position);
    selectPlace(id);
    onOpenDetail();
  };

  return (
    <div className="flex flex-col gap-3 px-(--inset) pt-(--inset)">
      <h2 className="text-title">{t("favoritesTitle")}</h2>
      {entries.length === 0 ? (
        <div role="status" className="materialize flex flex-col items-center gap-3 px-4 py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-heart/12">
            <Heart className="size-6 fill-heart text-heart" aria-hidden />
          </span>
          <p className="max-w-72 text-subhead text-muted-foreground">{t("favoritesEmpty")}</p>
        </div>
      ) : (
        <ul aria-label={t("favoritesList")} className="-mx-2 flex flex-col">
          {entries.map((entry) => (
            <FavoriteRow key={entry.place.id} entry={entry} onOpen={open} />
          ))}
        </ul>
      )}
    </div>
  );
}
