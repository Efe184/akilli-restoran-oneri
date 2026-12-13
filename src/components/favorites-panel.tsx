"use client";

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
    <div className="flex flex-col gap-3 p-3">
      <h2 className="px-1 text-base font-semibold tracking-tight">{t("favoritesTitle")}</h2>
      {entries.length === 0 ? (
        <p role="status" className="px-4 py-8 text-center text-sm text-muted-foreground">
          {t("favoritesEmpty")}
        </p>
      ) : (
        <ul aria-label={t("favoritesList")} className="flex flex-col gap-1">
          {entries.map((entry) => (
            <FavoriteRow key={entry.place.id} entry={entry} onOpen={open} />
          ))}
        </ul>
      )}
    </div>
  );
}
