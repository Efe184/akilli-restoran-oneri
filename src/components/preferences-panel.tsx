"use client";

import { useT } from "@/i18n/use-t";

/** D2 bu bileşenin gövdesini doldurur: kategori seçimi, mesafe kaydırıcısı, fiyat aralığı. */
export function PreferencesPanel() {
  const t = useT();
  return (
    <div role="status" className="p-6 text-center text-sm text-muted-foreground">
      <p className="font-medium text-foreground">{t("comingSoon")}</p>
      <p>{t("preferencesComingSoon")}</p>
    </div>
  );
}
