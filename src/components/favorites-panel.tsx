"use client";

import { useT } from "@/i18n/use-t";

/** D2 bu bileşenin gövdesini doldurur: favori ve oylanan mekanların listesi. */
export function FavoritesPanel() {
  const t = useT();
  return (
    <div role="status" className="p-6 text-center text-sm text-muted-foreground">
      <p className="font-medium text-foreground">{t("comingSoon")}</p>
      <p>{t("favoritesComingSoon")}</p>
    </div>
  );
}
