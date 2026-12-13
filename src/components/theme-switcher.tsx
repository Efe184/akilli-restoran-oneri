"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { OptionGroup, type Option } from "@/components/option-group";
import { useT } from "@/i18n/use-t";
import { useSettingsStore, type Theme } from "@/stores/settings-store";

const ICONS: Record<Theme, Option<Theme>["content"]> = {
  light: <Sun aria-hidden />,
  dark: <Moon aria-hidden />,
  system: <Monitor aria-hidden />,
};

// Görünür sıra: açık, koyu, sistem.
const ORDER: readonly Theme[] = ["light", "dark", "system"];

const LABEL_KEYS = { light: "themeLight", dark: "themeDark", system: "themeSystem" } as const;

export function ThemeSwitcher() {
  const t = useT();
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const options = ORDER.map((value) => ({ value, label: t(LABEL_KEYS[value]), content: ICONS[value] }));

  return <OptionGroup label={t("themeGroup")} options={options} value={theme} onChange={setTheme} />;
}
