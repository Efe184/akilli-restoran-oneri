import { createJSONStorage, type PersistStorage } from "zustand/middleware";

// localStorage okuma/yazma özel gezinme, kota ya da çerez engeli yüzünden fırlatabilir;
// kalıcılık çalışmasa bile uygulama bellekteki durumla çalışmaya devam etmeli.
const safeLocalStorage = () => ({
  getItem: (name: string): string | null => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      localStorage.setItem(name, value);
    } catch {
      // Yok sayılır: kalıcılık en iyi çabayla çalışır.
    }
  },
  removeItem: (name: string): void => {
    try {
      localStorage.removeItem(name);
    } catch {
      // Yok sayılır.
    }
  },
});

/**
 * Kalıcı depoların ortak depolaması. localStorage her çağrıda çözülür (modül yüklenirken değil):
 * sunucuda `window` olmadığından erişim hata verir, depo yine de `persist` API'sini taşır ve
 * okuma/yazma sessizce boşa gider. Gerçek yükleme tarayıcıda `hydrateStores()` ile yapılır.
 */
export function createAppStorage<S>(): PersistStorage<S> | undefined {
  return createJSONStorage<S>(() => safeLocalStorage());
}

/** Sunucuda ya da kalıcılığı kapalı ortamlarda kullanılan bellek içi depolama (testlerde de işe yarar). */
export function createMemoryStateStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (name: string) => data.get(name) ?? null,
    setItem: (name: string, value: string) => void data.set(name, value),
    removeItem: (name: string) => void data.delete(name),
  };
}
