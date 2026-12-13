"use client";

import { LoaderCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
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
import { SPRING_CALM } from "@/lib/springs";
import { useLocationStore } from "@/stores/location-store";
import { usePlacesStore } from "@/stores/places-store";
import { useUserDataStore } from "@/stores/user-data-store";
import { ListMessage, LoadingSkeleton } from "./list-states";
import { PlaceRow } from "./place-row";
import { SparseHint } from "./sparse-hint";

const SCROLLER = "scroll-edge absolute inset-0 overflow-y-auto";

// Uzamsal tutarlılık: detay sağdan girer ve sağa çıkar; liste hafifçe sola çekilip söner, dönüşte
// aynı yoldan geri gelir. Yay sıçramasızdır; liste kısa sürede söner ki iki katman üst üste okunmasın.
const LIST_HIDDEN = { x: "-12%", opacity: 0 };
const LIST_SHOWN = { x: "0%", opacity: 1 };
const DETAIL_OFFSTAGE = { x: "28%", opacity: 0 };
const DETAIL_ONSTAGE = { x: "0%", opacity: 1 };
const TRANSITION = { type: "spring", ...SPRING_CALM, opacity: { duration: 0.16, ease: "easeOut" } } as const;

interface RecommendationsPanelProps {
  ranked: ScoredPlace[];
  /** Detay asistandan açıldı: geri düğmesi "Sohbete dön" der (dönüşü SidePanel yapar). */
  backToAssistant?: boolean;
}

export function RecommendationsPanel({ ranked, backToAssistant = false }: RecommendationsPanelProps) {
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
  const detailScrollRef = useRef<HTMLDivElement>(null);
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

  // Seçili mekan varsa detay açılır; mekan ne listede ne kayıtlarda ise liste gösterilir.
  const detailTarget = resolveDetailTarget(selectedId, ranked, { favorites, ratings });
  const detailOpen = detailTarget !== null;

  // Liste detayın altında DOM'da kalır (yalnızca gizlenir); bu yüzden kaydırma konumu kendiliğinden
  // korunur. Detay her yeni mekanda en üstten başlar. Dönüşte az önce bakılan satır, konum değişmiş
  // olsa bile görünür kalır ve odak ona geçer (odak, kapanan detayın içinde kaybolmasın).
  useLayoutEffect(() => {
    if (detailOpen) {
      lastViewedId.current = selectedId;
      if (detailScrollRef.current) detailScrollRef.current.scrollTop = 0;
    } else if (wasDetailOpen.current) {
      const id = lastViewedId.current;
      const row = id ? listRef.current?.querySelector(`[data-place-id="${CSS.escape(id)}"]`) : null;
      row?.scrollIntoView({ block: "nearest" });
      const focusInsideDetail = detailScrollRef.current?.contains(document.activeElement) ?? false;
      if (focusInsideDetail) row?.querySelector("button")?.focus({ preventScroll: true });
    }
    wasDetailOpen.current = detailOpen;
  }, [detailOpen, selectedId]);

  return (
    <>
      <motion.div
        ref={listRef}
        className={SCROLLER}
        initial={false}
        animate={detailOpen ? LIST_HIDDEN : LIST_SHOWN}
        transition={TRANSITION}
        inert={detailOpen}
      >
        <div className="flex flex-col gap-3 px-(--inset) pt-(--inset)">
          <div className="flex items-end justify-between gap-2">
            <h2 className="text-title">{t("recommendationsTitle")}</h2>
            {placesStatus === "loading" && state === "ready" && (
              <span role="status" className="flex shrink-0 items-center gap-1 pb-0.5 text-caption text-muted-foreground">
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
              <ul aria-label={t("placesList")} className="-mx-2 flex flex-col">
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
                  <h3 className="pt-2 text-footnote font-semibold tracking-wide text-muted-foreground uppercase">
                    {t("otherPlaces")}
                  </h3>
                  {showOthers && (
                    <ul aria-label={t("otherPlacesList")} className="-mx-2 flex flex-col">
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
                    <Button
                      variant="tinted"
                      size="sm"
                      onClick={() => setExpanded((v) => !v)}
                      aria-expanded={showOthers}
                      className="self-start"
                    >
                      {showOthers ? t("showLess") : t("showMore", { count: others.length })}
                    </Button>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </motion.div>

      <AnimatePresence initial={false}>
        {detailTarget && (
          <motion.div
            key="detail"
            ref={detailScrollRef}
            className={SCROLLER}
            initial={DETAIL_OFFSTAGE}
            animate={DETAIL_ONSTAGE}
            exit={{ ...DETAIL_OFFSTAGE, pointerEvents: "none" }}
            transition={TRANSITION}
          >
            <PlaceDetail
              target={detailTarget}
              onBack={() => selectPlace(null)}
              backLabel={backToAssistant ? "chatDetailBack" : "detailBack"}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
