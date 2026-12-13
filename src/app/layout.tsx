import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/messages";
import { buildBootScript } from "@/lib/theme";
import { SETTINGS_STORAGE_KEY } from "@/stores/settings-store";
import "./globals.css";

// Tema ve dil ilk boyamadan önce <html> öğesine yazılır (Next.js: preventing-flash-before-hydration).
const BOOT_SCRIPT = buildBootScript(SETTINGS_STORAGE_KEY, LOCALES, DEFAULT_LOCALE);

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Akıllı Restoran Öneri",
  description: "Konumuna ve tercihlerine göre çevrendeki restoran, kafe ve yemek mekanlarını öneren harita uygulaması.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Betik <html> sınıfını ve dilini hidrasyondan önce değiştirdiği için bu öğede uyarı bastırılır.
    <html
      lang={DEFAULT_LOCALE}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="flex h-dvh flex-col overflow-hidden" suppressHydrationWarning>{children}</body>
    </html>
  );
}
