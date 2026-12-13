import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/messages";
import { buildBootScript } from "@/lib/theme";
import { SETTINGS_STORAGE_KEY } from "@/stores/settings-store";
import "./globals.css";

// Tema ve dil ilk boyamadan önce <html> öğesine yazılır (Next.js: preventing-flash-before-hydration).
const BOOT_SCRIPT = buildBootScript(SETTINGS_STORAGE_KEY, LOCALES, DEFAULT_LOCALE);

export const metadata: Metadata = {
  title: "Akıllı Restoran Öneri",
  description: "Konumuna ve tercihlerine göre çevrendeki restoran, kafe ve yemek mekanlarını öneren harita uygulaması.",
};

// Yazı tipi sistemden gelir (globals.css, --font-system): indirme yok, Apple aygıtlarında SF'nin
// optik boyutlandırması ve harf aralığı tabloları kendiliğinden çalışır.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Betik <html> sınıfını ve dilini hidrasyondan önce değiştirdiği için bu öğede uyarı bastırılır.
    <html lang={DEFAULT_LOCALE} className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="h-dvh overflow-hidden" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
