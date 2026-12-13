import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/messages";
import { SETTINGS_STORAGE_KEY, THEMES, sanitizeSettings } from "@/stores/settings-store";
import { buildBootScript, decideBoot, resolveTheme } from "./theme";

const decide = (raw: string | null, systemDark: boolean) => decideBoot(raw, systemDark, LOCALES, DEFAULT_LOCALE);
const record = (state: unknown) => JSON.stringify({ state, version: 1 });

describe("resolveTheme", () => {
  it("açık ve koyu seçim sistemi yok sayar", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("sistem seçiliyken işletim sistemi tercihini izler", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
});

describe("decideBoot", () => {
  it("kayıt yoksa sistem temasını ve varsayılan dili verir", () => {
    expect(decide(null, true)).toEqual({ dark: true, locale: DEFAULT_LOCALE });
    expect(decide(null, false)).toEqual({ dark: false, locale: DEFAULT_LOCALE });
  });

  it("bozuk kayıtta hata fırlatmaz, varsayılana döner", () => {
    for (const raw of ["", "{", "null", "42", '"x"', "[]", record(null), record("dark"), record({ theme: 5 })]) {
      expect(decide(raw, false), raw).toEqual({ dark: false, locale: DEFAULT_LOCALE });
    }
  });

  it("geçersiz alan yalnızca kendi varsayılanına döner", () => {
    expect(decide(record({ theme: "dark", locale: "xx" }), false)).toEqual({ dark: true, locale: DEFAULT_LOCALE });
    expect(decide(record({ theme: "mor", locale: "en" }), true)).toEqual({ dark: true, locale: "en" });
    expect(decide(record({ locale: "constructor" }), false).locale).toBe(DEFAULT_LOCALE);
  });

  it("depo mantığıyla (sanitizeSettings + resolveTheme) her girdide aynı kararı verir", () => {
    const themes: unknown[] = [...THEMES, "mor", 1, null, undefined];
    const locales: unknown[] = [...LOCALES, "xx", 1, null, undefined];
    for (const theme of themes) {
      for (const locale of locales) {
        for (const systemDark of [true, false]) {
          const settings = sanitizeSettings({ theme, locale });
          const expected = { dark: resolveTheme(settings.theme, systemDark) === "dark", locale: settings.locale };
          expect(decide(record({ theme, locale }), systemDark), JSON.stringify({ theme, locale, systemDark })).toEqual(expected);
        }
      }
    }
  });
});

interface FakeRoot {
  lang: string;
  dark: boolean;
  classList: { toggle: (name: string, force: boolean) => void };
}

/** Üretilen betiği sahte tarayıcı nesneleriyle çalıştırır. */
function runBootScript(env: { raw: string | null; systemDark?: boolean; storageThrows?: boolean; noMatchMedia?: boolean }) {
  const root: FakeRoot = {
    lang: "tr",
    dark: false,
    classList: {
      toggle: (name, force) => {
        if (name === "dark") root.dark = force;
      },
    },
  };
  const localStorage = {
    getItem: () => {
      if (env.storageThrows) throw new Error("erişim yok");
      return env.raw;
    },
  };
  const window = env.noMatchMedia ? {} : { matchMedia: () => ({ matches: env.systemDark ?? false }) };
  const script = buildBootScript(SETTINGS_STORAGE_KEY, LOCALES, DEFAULT_LOCALE);
  new Function("localStorage", "window", "document", script)(localStorage, window, { documentElement: root });
  return root;
}

describe("buildBootScript", () => {
  it("kayıtlı koyu temayı ve dili <html> öğesine yazar", () => {
    const root = runBootScript({ raw: record({ theme: "dark", locale: "en" }) });
    expect(root.dark).toBe(true);
    expect(root.lang).toBe("en");
  });

  it("açık seçiliyken sistem koyu olsa da koyu yapmaz", () => {
    expect(runBootScript({ raw: record({ theme: "light" }), systemDark: true }).dark).toBe(false);
  });

  it("kayıt yoksa sistem temasını izler", () => {
    expect(runBootScript({ raw: null, systemDark: true }).dark).toBe(true);
    expect(runBootScript({ raw: null, systemDark: false }).dark).toBe(false);
  });

  it("localStorage ya da matchMedia hata verse de çalışır", () => {
    expect(runBootScript({ raw: null, storageThrows: true, systemDark: true }).dark).toBe(true);
    expect(runBootScript({ raw: record({ theme: "dark" }), noMatchMedia: true }).dark).toBe(true);
  });

  it("bozuk kayıtta hata fırlatmaz", () => {
    expect(() => runBootScript({ raw: "{bozuk" })).not.toThrow();
  });

  it("depolama anahtarı betikte yer alır", () => {
    expect(buildBootScript(SETTINGS_STORAGE_KEY, LOCALES, DEFAULT_LOCALE)).toContain(SETTINGS_STORAGE_KEY);
  });
});
