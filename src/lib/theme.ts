import type { Theme } from "@/stores/settings-store";

export type ResolvedTheme = "light" | "dark";

export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

/** React tarafının kararı: "sistem" seçiliyse işletim sistemi tercihi belirler. */
export function resolveTheme(theme: Theme, systemDark: boolean): ResolvedTheme {
  return theme === "dark" || (theme === "system" && systemDark) ? "dark" : "light";
}

export interface BootDecision {
  dark: boolean;
  locale: string;
}

// `decideBoot` ve `applyDocumentState` sayfaya satır içi betik olarak gömülür (`Function.toString`),
// bu yüzden dışarıdaki hiçbir değişkene başvurmaz; ihtiyaçları parametre olarak gelir.

/**
 * Açılış betiğinin kararı: ham `aro:settings` kaydından koyu tema mı, hangi dil. Kayıt yoksa ya da
 * bozuksa tema "sistem", dil varsayılan olur; hiçbir durumda hata fırlatmaz. Geçersiz alan,
 * `sanitizeSettings` ile aynı biçimde yalnızca kendi varsayılanına döner.
 */
export function decideBoot(
  raw: string | null,
  systemDark: boolean,
  locales: readonly string[],
  fallbackLocale: string,
): BootDecision {
  let state: Record<string, unknown> = {};
  try {
    const parsed: unknown = raw === null ? null : JSON.parse(raw);
    const inner = typeof parsed === "object" && parsed !== null ? (parsed as { state?: unknown }).state : null;
    if (typeof inner === "object" && inner !== null) state = inner as Record<string, unknown>;
  } catch {
    // Bozuk kayıt: varsayılanlarla devam edilir.
  }
  const theme = state.theme;
  const locale = state.locale;
  return {
    dark: theme === "dark" || (theme !== "light" && systemDark),
    locale: typeof locale === "string" && locales.indexOf(locale) !== -1 ? locale : fallbackLocale,
  };
}

/** Kararı <html> öğesine yazar. Hem açılış betiği hem React aynı işlevi kullanır. `color-scheme` CSS'ten gelir. */
export function applyDocumentState(root: HTMLElement, dark: boolean, locale: string): void {
  root.classList.toggle("dark", dark);
  root.lang = locale;
}

/**
 * React'ten önce, HTML ayrıştırılırken çalışan betik (bkz. Next.js "preventing flash before hydration").
 * localStorage ya da matchMedia erişimi hata verirse ilgili girdi yokmuş gibi davranılır.
 */
export function buildBootScript(storageKey: string, locales: readonly string[], fallbackLocale: string): string {
  return (
    "(function(){try{" +
    "var r=null;try{r=localStorage.getItem(" + JSON.stringify(storageKey) + ")}catch(e){}" +
    "var s=false;try{s=window.matchMedia(" + JSON.stringify(DARK_SCHEME_QUERY) + ").matches}catch(e){}" +
    `var d=(${decideBoot.toString()})(r,s,${JSON.stringify(locales)},${JSON.stringify(fallbackLocale)});` +
    `(${applyDocumentState.toString()})(document.documentElement,d.dark,d.locale)` +
    "}catch(e){}})()"
  );
}
