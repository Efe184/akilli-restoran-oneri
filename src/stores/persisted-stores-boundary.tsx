"use client";

import { Suspense, use, type ReactNode } from "react";
import { browser } from "react-dom";
import { hydrateStores } from "./hydration";

function BrowserOnly({ children }: { children: ReactNode }) {
  // Sunucuda en yakın Suspense'e askıya alınır; tarayıcıda çözülünce depolar çocuklardan ÖNCE yüklenir.
  use(browser("Kalıcı depolar LocalStorage'dan okunur."));
  hydrateStores();
  return <>{children}</>;
}

/**
 * Kalıcı depoları okuyan her şeyi (tercih, favori, tema, dil) sarar. Çocuklar yalnızca tarayıcıda
 * çizilir; sunucu HTML'i `fallback` olur. Böylece sunucu/tarayıcı uyumsuzluğu oluşmaz.
 */
export function PersistedStoresBoundary({
  fallback = null,
  children,
}: {
  fallback?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Suspense fallback={fallback}>
      <BrowserOnly>{children}</BrowserOnly>
    </Suspense>
  );
}
