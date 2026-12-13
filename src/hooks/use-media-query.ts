import { useCallback, useSyncExternalStore } from "react";

/** Masaüstü düzeni (yüzen sol panel) bu genişlikten başlar; Tailwind'in `md` kırılımıyla aynıdır. */
export const DESKTOP_QUERY = "(min-width: 48rem)";
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** CSS medya sorgusunun anlık sonucu; sorgu değişince yeniden çizilir. Sunucuda false. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
