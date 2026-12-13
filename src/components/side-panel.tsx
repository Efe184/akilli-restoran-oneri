"use client";

import { useRef, useState } from "react";
import { FavoritesPanel } from "@/components/favorites-panel";
import { PreferencesPanel } from "@/components/preferences-panel";
import { RecommendationsPanel } from "@/components/recommendations/recommendations-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useT } from "@/i18n/use-t";
import type { ScoredPlace } from "@/lib/scoring";
import { usePlacesStore } from "@/stores/places-store";

type TabId = "recommendations" | "preferences" | "favorites";

function isTabId(value: unknown): value is TabId {
  return value === "recommendations" || value === "preferences" || value === "favorites";
}

/** Sol panel: üç sekme. Sekme çubuğu sabit, içerik kendi içinde kayar. */
export function SidePanel({ ranked }: { ranked: ScoredPlace[] }) {
  const t = useT();
  const recommendationsScrollRef = useRef<HTMLDivElement>(null);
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
      className="min-h-0 flex-1 gap-0"
    >
      <TabsList aria-label={t("tabsLabel")} className="mx-3 my-2 w-auto shrink-0">
        <TabsTrigger value="recommendations">{t("tabRecommendations")}</TabsTrigger>
        <TabsTrigger value="preferences">{t("tabPreferences")}</TabsTrigger>
        <TabsTrigger value="favorites">{t("tabFavorites")}</TabsTrigger>
      </TabsList>
      <TabsContent ref={recommendationsScrollRef} value="recommendations" className="min-h-0 overflow-y-auto">
        <RecommendationsPanel ranked={ranked} scrollRef={recommendationsScrollRef} />
      </TabsContent>
      <TabsContent value="preferences" className="min-h-0 overflow-y-auto">
        <PreferencesPanel />
      </TabsContent>
      <TabsContent value="favorites" className="min-h-0 overflow-y-auto">
        <FavoritesPanel ranked={ranked} onOpenDetail={() => setTab("recommendations")} />
      </TabsContent>
    </Tabs>
  );
}
