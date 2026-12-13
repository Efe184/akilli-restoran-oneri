"use client";

import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { useT } from "@/i18n/use-t";

/**
 * Haritanın sağ üstünde yüzen tema ve dil denetimleri. Ayrı bir başlık çubuğu yerine küçük bir
 * malzeme yüzey: haritadan yer çalmaz. Dar ekranda dikey durur (Apple Haritalar'daki düğme yığını).
 */
export function DisplaySettings() {
  const t = useT();
  return (
    <section
      aria-label={t("displaySettings")}
      className="material-regular materialize flex items-center gap-1 rounded-card p-1 max-md:flex-col"
    >
      <ThemeSwitcher />
      <span aria-hidden className="h-5 w-px bg-border max-md:h-px max-md:w-6" />
      <LocaleSwitcher />
    </section>
  );
}
