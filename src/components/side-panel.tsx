"use client";

import { useState, type HTMLAttributes, type ReactNode } from "react";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { FavoritesPanel } from "@/components/favorites-panel";
import { PreferencesPanel } from "@/components/preferences-panel";
import { RecommendationsPanel } from "@/components/recommendations/recommendations-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useT } from "@/i18n/use-t";
import type { ScoredPlace } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import { usePlacesStore } from "@/stores/places-store";

const TAB_IDS = ["recommendations", "preferences", "favorites", "assistant"] as const;
type TabId = (typeof TAB_IDS)[number];

function isTabId(value: unknown): value is TabId {
  return (TAB_IDS as readonly unknown[]).includes(value);
}

interface SidePanelProps {
  ranked: ScoredPlace[];
  /** Sekmelerin üstündeki parça: masaüstünde uygulama adı, alt panelde tutamak. */
  top: ReactNode;
  /** Başlık bölgesine eklenecek nitelikler (alt panelde sürükleme dinleyicileri). */
  headerProps?: HTMLAttributes<HTMLDivElement>;
}

const SCROLLER = "scroll-edge min-h-0 overflow-y-auto";

/** Panelin içeriği: dört sekme. Başlık (sekmeler dahil) sabit, içerik kendi içinde kayar. */
export function SidePanel({ ranked, top, headerProps }: SidePanelProps) {
  const t = useT();
  const [tab, setTab] = useState<TabId>("recommendations");
  const selectedId = usePlacesStore((s) => s.selectedPlaceId);
  const [seenSelectedId, setSeenSelectedId] = useState(selectedId);
  // Detay asistandan açıldıysa "geri" oraya döner; kullanıcı sekmeyi kendisi değiştirirse unutulur.
  const [returnTo, setReturnTo] = useState<TabId | null>(null);
  const selectPlace = usePlacesStore((s) => s.selectPlace);

  // Haritadan bir mekan seçilince detay Öneriler sekmesinde olduğu için oraya geçilir.
  // Efekt yerine çizim sırasında ayarlanır: ek bir çizim turu ve titreme olmaz.
  if (selectedId !== seenSelectedId) {
    setSeenSelectedId(selectedId);
    if (selectedId !== null) setTab("recommendations");
    else if (returnTo !== null) {
      setTab(returnTo);
      setReturnTo(null);
    }
  }

  const openFromAssistant = (id: string) => {
    setReturnTo("assistant");
    selectPlace(id);
  };

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        if (!isTabId(value)) return;
        setTab(value);
        setReturnTo(null);
      }}
      className="h-full min-h-0"
    >
      <div {...headerProps} className={cn("shrink-0 px-(--inset) pb-1", headerProps?.className)}>
        {top}
        <TabsList aria-label={t("tabsLabel")} className="w-full">
          <TabsTrigger value="recommendations">{t("tabRecommendations")}</TabsTrigger>
          <TabsTrigger value="preferences">{t("tabPreferences")}</TabsTrigger>
          <TabsTrigger value="favorites">{t("tabFavorites")}</TabsTrigger>
          <TabsTrigger value="assistant">{t("tabAssistant")}</TabsTrigger>
        </TabsList>
      </div>
      {/* Önerilerde liste ve detay iki ayrı kaydırma katmanıdır; kaydırmayı panelin kendisi yönetir. */}
      <TabsContent value="recommendations" className="content-in relative min-h-0 overflow-hidden">
        <RecommendationsPanel ranked={ranked} backToAssistant={returnTo === "assistant"} />
      </TabsContent>
      <TabsContent value="preferences" className={cn("content-in", SCROLLER)}>
        <PreferencesPanel />
      </TabsContent>
      <TabsContent value="favorites" className={cn("content-in", SCROLLER)}>
        <FavoritesPanel ranked={ranked} onOpenDetail={() => setTab("recommendations")} />
      </TabsContent>
      {/* Sekmeden çıkınca da yerinde kalır: yazılan taslak, kaydırma ve uygulanan teklifler korunur. */}
      <TabsContent value="assistant" keepMounted className="content-in relative min-h-0 overflow-hidden">
        <AssistantPanel ranked={ranked} active={tab === "assistant"} onOpenPlace={openFromAssistant} />
      </TabsContent>
    </Tabs>
  );
}
