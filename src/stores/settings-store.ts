import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_LOCALE, messages, type Locale } from "@/i18n/messages";
import { createAppStorage } from "./storage";

export const SETTINGS_STORAGE_KEY = "aro:settings";

export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export const DEFAULT_THEME: Theme = "system";

interface Settings {
  theme: Theme;
  locale: Locale;
}

interface SettingsState extends Settings {
  setTheme: (theme: Theme) => void;
  setLocale: (locale: Locale) => void;
}

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && Object.hasOwn(messages, value);
}

/** Bozuk alan yalnızca kendi varsayılanına döner; öteki alan korunur. */
export function sanitizeSettings(raw: unknown): Settings {
  const source = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    theme: isTheme(source.theme) ? source.theme : DEFAULT_THEME,
    locale: isLocale(source.locale) ? source.locale : DEFAULT_LOCALE,
  };
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: DEFAULT_THEME,
      locale: DEFAULT_LOCALE,

      setTheme: (theme) => {
        if (isTheme(theme)) set({ theme });
      },
      setLocale: (locale) => {
        if (isLocale(locale)) set({ locale });
      },
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      storage: createAppStorage<Settings>(),
      skipHydration: true,
      partialize: ({ theme, locale }) => ({ theme, locale }),
      migrate: (persisted) => sanitizeSettings(persisted),
      merge: (persisted, current) => ({ ...current, ...sanitizeSettings(persisted) }),
    },
  ),
);
