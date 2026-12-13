import { useSyncExternalStore } from "react";
import { usePreferencesStore } from "./preferences-store";
import { useSettingsStore } from "./settings-store";
import { useUserDataStore } from "./user-data-store";

// Kalıcı depolar `skipHydration: true` ile kurulur: LocalStorage'ı sunucu göremez, bu yüzden
// ilk sunucu ve hidrasyon çizimi hep varsayılan durumla yapılır. Gerçek veri ancak tarayıcıda,
// `hydrateStores()` ile yüklenir. Bunu render'ı tarayıcıya erteleyen
// `PersistedStoresBoundary` yapar (bkz. persisted-stores-boundary.tsx).

let hydrated = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function areStoresHydrated(): boolean {
  return hydrated;
}

/**
 * Üç kalıcı depoyu LocalStorage'dan yükler. Birden çok kez çağrılması zararsızdır (tek sefer çalışır).
 * localStorage eşzamanlı olduğundan dönüşte yükleme bitmiştir. Bozuk veri depolarda sanitize
 * edilir; okuma hatası olursa depo varsayılanıyla kalır.
 */
export function hydrateStores(): void {
  if (hydrated) return;
  if (typeof window === "undefined") return;
  hydrated = true;
  void usePreferencesStore.persist.rehydrate();
  void useUserDataStore.persist.rehydrate();
  void useSettingsStore.persist.rehydrate();
  // Render sırasında çağrılabildiği için dinleyiciler render dışında haberdar edilir.
  queueMicrotask(notify);
}

/** Sınırın dışında kalan bileşenler için: yükleme bitene kadar (ve sunucuda) false. */
export function useStoresHydrated(): boolean {
  return useSyncExternalStore(subscribe, areStoresHydrated, () => false);
}

/** Yalnızca testler için. */
export function resetHydrationForTests() {
  hydrated = false;
}
