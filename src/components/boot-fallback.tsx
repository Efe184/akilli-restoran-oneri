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

/** Kalıcı depolar tarayıcıda okunana kadar gösterilen sunucu iskeleti. Renkler tema sınıfından gelir. */
export function BootFallback() {
  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
        <h1 className="font-semibold tracking-tight">
          <Localized messageKey="appName" />
        </h1>
      </header>
      <div role="status" className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        <Localized messageKey="appLoading" />
      </div>
    </>
  );
}
