"use client";

import { LoaderCircle } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { PlaceDetail } from "@/components/place-detail/place-detail";
import { Button } from "@/components/ui/button";
import { refetchPlaces } from "@/hooks/use-places-sync";
import { useT } from "@/i18n/use-t";
import { resolveDetailTarget } from "@/lib/detail-target";
import {
  classifyPlacesError,
  deriveListState,
  splitRecommendations,
} from "@/lib/recommendations";
import type { ScoredPlace } from "@/lib/scoring";
import { useLocationStore } from "@/stores/location-store";
import { usePlacesStore } from "@/stores/places-store";
import { useUserDataStore } from "@/stores/user-data-store";
import { ListMessage, LoadingSkeleton } from "./list-states";
import { PlaceRow } from "./place-row";
import { SparseHint } from "./sparse-hint";

interface RecommendationsPanelProps {
  ranked: ScoredPlace[];
  /** Panelin kendi kaydırma kapsayıcısı (sekme içeriği); liste konumunu saklamak için. */
  scrollRef: RefObject<HTMLElement | null>;
}

export function RecommendationsPanel({ ranked, scrollRef }: RecommendationsPanelProps) {
  const t = useT();
  const locationStatus = useLocationStore((s) => s.status);
  const hasPosition = useLocationStore((s) => s.position !== null);
  const placesStatus = usePlacesStore((s) => s.status);
  const placesError = usePlacesStore((s) => s.error);
  const placesCount = usePlacesStore((s) => s.places.length);
  const selectedId = usePlacesStore((s) => s.selectedPlaceId);
  const selectPlace = usePlacesStore((s) => s.selectPlace);
  const favorites = useUserDataStore((s) => s.favorites);
  const ratings = useUserDataStore((s) => s.ratings);
  const [expanded, setExpanded] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const savedScroll = useRef(0);
  const lastViewedId = useRef<string | null>(null);
  const wasDetailOpen = useRef(false);

  const state = deriveListState({
    locationStatus,
    hasPosition,
    placesStatus,
    placesCount,
    rankedCount: ranked.length,
  });
  const { top, others } = useMemo(() => splitRecommendations(ranked), [ranked]);

  // Haritadan seçilen mekan kapalı bölümde kalmasın diye bölüm kendiliğinden açılır.
  const selectedInOthers = selectedId !== null && others.some((s) => s.place.id === selectedId);
  const showOthers = expanded || selectedInOthers;

  const handleSelect = useCallback((id: string) => selectPlace(id), [selectPlace]);

  // Seçili mekan varsa liste yerine detay açılır; mekan ne listede ne kayıtlarda ise liste gösterilir.
  const detailTarget = resolveDetailTarget(selectedId, ranked, { favorites, ratings });
  const detailOpen = detailTarget !== null;

  // Liste ve detay aynı kaydırma kapsayıcısını paylaşır; detay açılınca liste DOM'dan kalktığı için
  // tarayıcı konumu sıfırlar. Bu yüzden konum kaydırılırken saklanır ve dönüşte geri yüklenir.
  // Liste DOM'da yokken (detay açık) gelen kaydırma olayları yok sayılır.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const onScroll = () => {
      if (listRef.current) savedScroll.current = scroller.scrollTop;
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [scrollRef]);

  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    if (detailOpen) {
      lastViewedId.current = selectedId;
      scroller.scrollTop = 0;
    } else if (wasDetailOpen.current) {
      scroller.scrollTop = savedScroll.current;
      // Az önce bakılan satır, konum değişmiş olsa bile görünür kalsın.
      const id = lastViewedId.current;
      const row = id ? listRef.current?.querySelector(`[data-place-id="${CSS.escape(id)}"]`) : null;
      row?.scrollIntoView({ block: "nearest" });
    }
    wasDetailOpen.current = detailOpen;
  }, [detailOpen, selectedId, scrollRef]);

  if (detailTarget) {
    return <PlaceDetail target={detailTarget} onBack={() => selectPlace(null)} />;
  }

  return (
    <div ref={listRef} className="flex flex-col gap-3 p-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-base font-semibold tracking-tight">{t("recommendationsTitle")}</h2>
        {placesStatus === "loading" && state === "ready" && (
          <span role="status" className="flex items-center gap-1 text-xs text-muted-foreground">
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
            {t("refreshing")}
          </span>
        )}
      </div>

      {state === "loading" && <LoadingSkeleton />}
      {state !== "ready" && state !== "loading" && (
        <ListMessage state={state} errorKind={classifyPlacesError(placesError)} onRetry={refetchPlaces} />
      )}

      {/* Yükleme sürerken eldeki sayı eski olabileceğinden ipucu gösterilmez. */}
      {placesStatus !== "loading" && (state === "empty_area" || state === "no_match") && (
        <SparseHint rankedCount={ranked.length} showSummary={false} />
      )}

      {state === "ready" && (
        <>
          {placesStatus !== "loading" && <SparseHint rankedCount={ranked.length} showSummary />}
          <ul aria-label={t("placesList")} className="flex flex-col gap-1">
            {top.map((scored, index) => (
              <PlaceRow
                key={scored.place.id}
                scored={scored}
                rank={index + 1}
                selected={scored.place.id === selectedId}
                onSelect={handleSelect}
              />
            ))}
          </ul>

          {others.length > 0 && (
            <section className="flex flex-col gap-1">
              <h3 className="px-1 pt-2 text-sm font-semibold text-muted-foreground">{t("otherPlaces")}</h3>
              {showOthers && (
                <ul aria-label={t("otherPlacesList")} className="flex flex-col gap-1">
                  {others.map((scored, index) => (
                    <PlaceRow
                      key={scored.place.id}
                      scored={scored}
                      rank={top.length + index + 1}
                      selected={scored.place.id === selectedId}
                      onSelect={handleSelect}
                    />
                  ))}
                </ul>
              )}
              {!selectedInOthers && (
                <Button variant="ghost" size="sm" onClick={() => setExpanded((v) => !v)} aria-expanded={showOthers}>
                  {showOthers ? t("showLess") : t("showMore", { count: others.length })}
                </Button>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
