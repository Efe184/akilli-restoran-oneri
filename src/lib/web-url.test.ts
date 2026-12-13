import { describe, expect, it } from "vitest";
import { toSafeWebUrl } from "./web-url";

describe("toSafeWebUrl", () => {
  it("http ve https adreslerini kabul eder", () => {
    expect(toSafeWebUrl("https://www.ornek.com/menu")).toEqual({
      href: "https://www.ornek.com/menu",
      host: "ornek.com",
    });
    expect(toSafeWebUrl("http://ornek.com")?.href).toBe("http://ornek.com/");
  });

  it("şemasız adrese https ekler", () => {
    expect(toSafeWebUrl("www.ornek.com")?.href).toBe("https://www.ornek.com/");
  });

  it("tehlikeli ve desteklenmeyen şemaları reddeder", () => {
    expect(toSafeWebUrl("javascript:alert(1)")).toBeNull();
    expect(toSafeWebUrl("JAVASCRIPT:alert(1)")).toBeNull();
    expect(toSafeWebUrl("data:text/html,<b>x</b>")).toBeNull();
    expect(toSafeWebUrl("ftp://ornek.com")).toBeNull();
    expect(toSafeWebUrl("mailto:a@ornek.com")).toBeNull();
  });

  it("boş ve bozuk değerleri reddeder", () => {
    expect(toSafeWebUrl(null)).toBeNull();
    expect(toSafeWebUrl("   ")).toBeNull();
    expect(toSafeWebUrl("http://")).toBeNull();
  });
});
