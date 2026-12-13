import { beforeEach, describe, expect, it } from "vitest";
import { createJSONStorage } from "zustand/middleware";
import {
  isLocale,
  isTheme,
  sanitizeSettings,
  SETTINGS_STORAGE_KEY,
  useSettingsStore,
} from "./settings-store";
import { createMemoryStateStorage } from "./storage";

const state = () => useSettingsStore.getState();

beforeEach(() => {
  useSettingsStore.setState({ theme: "system", locale: "tr" });
});

describe("eylemler", () => {
  it("varsayılanlar", () => {
    expect(state().theme).toBe("system");
    expect(state().locale).toBe("tr");
  });
  it("setTheme ve setLocale", () => {
    state().setTheme("dark");
    state().setLocale("en");
    expect(state().theme).toBe("dark");
    expect(state().locale).toBe("en");
  });
  it("geçersiz değerleri yok sayar", () => {
    state().setTheme("mor" as never);
    state().setLocale("de" as never);
    expect(state().theme).toBe("system");
    expect(state().locale).toBe("tr");
  });
});

describe("doğrulama", () => {
  it("isTheme / isLocale", () => {
    expect(isTheme("light")).toBe(true);
    expect(isTheme("toString")).toBe(false);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("toString")).toBe(false);
    expect(isLocale(null)).toBe(false);
  });
  it("sanitizeSettings alanları ayrı ayrı kurtarır", () => {
    expect(sanitizeSettings({ theme: "dark", locale: "en" })).toEqual({ theme: "dark", locale: "en" });
    expect(sanitizeSettings({ theme: "dark", locale: "xx" })).toEqual({ theme: "dark", locale: "tr" });
    expect(sanitizeSettings({ theme: 3, locale: "en" })).toEqual({ theme: "system", locale: "en" });
    expect(sanitizeSettings(null)).toEqual({ theme: "system", locale: "tr" });
    expect(sanitizeSettings("dark")).toEqual({ theme: "system", locale: "tr" });
  });
});

describe("kalıcılık", () => {
  it("yazar ve bozuk kaydı temizleyerek yükler", async () => {
    const memory = createMemoryStateStorage();
    useSettingsStore.persist.setOptions({ storage: createJSONStorage(() => memory) });
    state().setTheme("light");
    expect(JSON.parse(memory.data.get(SETTINGS_STORAGE_KEY) ?? "null")).toEqual({
      version: 1,
      state: { theme: "light", locale: "tr" },
    });

    memory.data.set(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ version: 1, state: { theme: "neon", locale: "en" } }),
    );
    await useSettingsStore.persist.rehydrate();
    expect(state().theme).toBe("system");
    expect(state().locale).toBe("en");
  });
});
