"use client";

import { useState, type HTMLAttributes, type ReactNode } from "react";
import { FavoritesPanel } from "@/components/favorites-panel";
import { PreferencesPanel } from "@/components/preferences-panel";
import { RecommendationsPanel } from "@/components/recommendations/recommendations-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useT } from "@/i18n/use-t";
import type { ScoredPlace } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import { usePlacesStore } from "@/stores/places-store";

type TabId = "recommendations" | "preferences" | "favorites";

function isTabId(value: unknown): value is TabId {
  return value === "recommendations" || value === "preferences" || value === "favorites";
}

interface SidePanelProps {
  ranked: ScoredPlace[];
  /** Sekmelerin üstündeki parça: masaüstünde uygulama adı, alt panelde tutamak. */
  top: ReactNode;
  /** Başlık bölgesine eklenecek nitelikler (alt panelde sürükleme dinleyicileri). */
  headerProps?: HTMLAttributes<HTMLDivElement>;
}

const SCROLLER = "scroll-edge min-h-0 overflow-y-auto";

/** Panelin içeriği: üç sekme. Başlık (sekmeler dahil) sabit, içerik kendi içinde kayar. */
export function SidePanel({ ranked, top, headerProps }: SidePanelProps) {
  const t = useT();
  const [tab, setTab] = useState<TabId>("recommendations");
  const selectedId = usePlacesStore((s) => s.selectedPlaceId);
  const [seenSelectedId, setSeenSelectedId] = useState(selectedId);

  // Haritadan bir mekan seçilince detay Öneriler sekmesinde olduğu için oraya geçilir.
  // Efekt yerine çizim sırasında ayarlanır: ek bir çizim turu ve titreme olmaz.
  if (selectedId !== seenSelectedId) {
    setSeenSelectedId(selectedId);
    if (selectedId !== null) setTab("recommendations");
  }

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        if (isTabId(value)) setTab(value);
      }}
      className="h-full min-h-0"
    >
      <div {...headerProps} className={cn("shrink-0 px-(--inset) pb-1", headerProps?.className)}>
        {top}
        <TabsList aria-label={t("tabsLabel")} className="w-full">
          <TabsTrigger value="recommendations">{t("tabRecommendations")}</TabsTrigger>
          <TabsTrigger value="preferences">{t("tabPreferences")}</TabsTrigger>
          <TabsTrigger value="favorites">{t("tabFavorites")}</TabsTrigger>
        </TabsList>
      </div>
      {/* Önerilerde liste ve detay iki ayrı kaydırma katmanıdır; kaydırmayı panelin kendisi yönetir. */}
      <TabsContent value="recommendations" className="content-in relative min-h-0 overflow-hidden">
        <RecommendationsPanel ranked={ranked} />
      </TabsContent>
      <TabsContent value="preferences" className={cn("content-in", SCROLLER)}>
        <PreferencesPanel />
      </TabsContent>
      <TabsContent value="favorites" className={cn("content-in", SCROLLER)}>
        <FavoritesPanel ranked={ranked} onOpenDetail={() => setTab("recommendations")} />
      </TabsContent>
    </Tabs>
  );
}
