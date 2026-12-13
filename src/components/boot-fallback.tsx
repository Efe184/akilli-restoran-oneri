import { LoaderCircle } from "lucide-react";
import { LOCALES, translate, type Locale, type MessageKey } from "@/i18n/messages";

// Tailwind sınıfları dizge olarak taranır, bu yüzden dile göre görünürlük sınıfları tam yazılır.
const SHOWN_WHEN_HTML_LANG: Record<Locale, string> = {
  tr: "hidden [html[lang=tr]_&]:inline",
  en: "hidden [html[lang=en]_&]:inline",
};

/**
 * Sunucu iskeleti kayıtlı dili bilemez; her dilin metni basılır ve açılış betiğinin ayarladığı
 * `<html lang>` ile yalnızca biri görünür.
 */
function Localized({ messageKey }: { messageKey: MessageKey }) {
  return LOCALES.map((locale) => (
    <span key={locale} lang={locale} className={SHOWN_WHEN_HTML_LANG[locale]}>
      {translate(locale, messageKey)}
    </span>
  ));
}

/**
 * Kalıcı depolar tarayıcıda okunana kadar gösterilen sunucu iskeleti. Asıl ekranla aynı düzen: tam
 * ekran zemin üstünde yüzen panel (masaüstünde solda, dar ekranda altta). Renkler tema sınıfından gelir.
 */
export function BootFallback() {
  return (
    <main className="relative h-dvh w-full overflow-clip bg-background">
      <div className="material-thick absolute inset-x-0 bottom-0 flex h-[55dvh] flex-col gap-4 rounded-t-surface px-(--inset) pt-(--inset) md:top-(--gutter) md:bottom-(--gutter) md:left-(--gutter) md:h-auto md:w-(--panel-width) md:rounded-surface">
        <h1 className="text-headline">
          <Localized messageKey="appName" />
        </h1>
        <div aria-hidden className="h-9 rounded-control bg-fill max-md:h-11" />
        <div role="status" className="flex flex-1 items-center justify-center gap-2 text-subhead text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          <Localized messageKey="appLoading" />
        </div>
      </div>
    </main>
  );
}
