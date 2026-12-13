import type { ResolvedTheme } from "./theme";

export const LIBERTY_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
export const DARK_STYLE_URL = "https://tiles.openfreemap.org/styles/dark";

/** Açık temada `liberty`, koyu temada `dark` stili. */
export function mapStyleUrl(theme: ResolvedTheme): string {
  return theme === "dark" ? DARK_STYLE_URL : LIBERTY_STYLE_URL;
}
