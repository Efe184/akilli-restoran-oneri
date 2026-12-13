"use client";

import { FavoritesPanel } from "@/components/favorites-panel";
import { PreferencesPanel } from "@/components/preferences-panel";
import { RecommendationsPanel } from "@/components/recommendations/recommendations-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useT } from "@/i18n/use-t";
import type { ScoredPlace } from "@/lib/scoring";

/** Sol panel: üç sekme. Sekme çubuğu sabit, içerik kendi içinde kayar. */
export function SidePanel({ ranked }: { ranked: ScoredPlace[] }) {
  const t = useT();
  return (
    <Tabs defaultValue="recommendations" className="min-h-0 flex-1 gap-0">
      <TabsList aria-label={t("tabsLabel")} className="mx-3 my-2 w-auto shrink-0">
        <TabsTrigger value="recommendations">{t("tabRecommendations")}</TabsTrigger>
        <TabsTrigger value="preferences">{t("tabPreferences")}</TabsTrigger>
        <TabsTrigger value="favorites">{t("tabFavorites")}</TabsTrigger>
      </TabsList>
      <TabsContent value="recommendations" className="min-h-0 overflow-y-auto">
        <RecommendationsPanel ranked={ranked} />
      </TabsContent>
      <TabsContent value="preferences" className="min-h-0 overflow-y-auto">
        <PreferencesPanel />
      </TabsContent>
      <TabsContent value="favorites" className="min-h-0 overflow-y-auto">
        <FavoritesPanel />
      </TabsContent>
    </Tabs>
  );
}
