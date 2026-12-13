"use client";

import { useEffect, useLayoutEffect } from "react";
import { useResolvedTheme } from "@/hooks/use-resolved-theme";
import { useLocale, useT } from "@/i18n/use-t";
import { applyDocumentState } from "@/lib/theme";

/**
 * <html> sınıfını/dilini ve belge başlığını ayarlardan eşler. İlk boyamayı açılış betiği (layout.tsx)
 * yapar; bu bileşen sonraki değişiklikleri ve geliştirmedeki Strict Mode yeniden bağlanmasını karşılar.
 */
export function DocumentSync() {
  const theme = useResolvedTheme();
  const locale = useLocale();
  const t = useT();

  // Boyamadan önce çalışsın diye layout effect; betikle aynı işlevi kullanır.
  useLayoutEffect(() => {
    applyDocumentState(document.documentElement, theme === "dark", locale);
  }, [theme, locale]);

  const title = t("appName");
  useEffect(() => {
    document.title = title;
  }, [title]);

  return null;
}
