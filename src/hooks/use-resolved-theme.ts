import { useSyncExternalStore } from "react";
import { DARK_SCHEME_QUERY, resolveTheme, type ResolvedTheme } from "@/lib/theme";
import { useSettingsStore } from "@/stores/settings-store";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DARK_SCHEME_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const getSystemDark = () => window.matchMedia(DARK_SCHEME_QUERY).matches;
const getServerSystemDark = () => false;

/** Seçili temayı ("sistem" dahil) açık/koyuya çözer; işletim sistemi teması değişince yeniden çizilir. */
export function useResolvedTheme(): ResolvedTheme {
  const theme = useSettingsStore((s) => s.theme);
  const systemDark = useSyncExternalStore(subscribe, getSystemDark, getServerSystemDark);
  return resolveTheme(theme, systemDark);
}
