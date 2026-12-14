import { describe, expect, it } from "vitest";
import { sampleRequest } from "./fixtures";
import { CHAT_LIMITS } from "./types";
import { parseChatRequest } from "./request";

interface Body {
  messages: Record<string, unknown>[];
  context: {
    locale: unknown;
    preferences: Record<string, unknown>;
    places: Record<string, unknown>[];
  };
  [extra: string]: unknown;
}

function validBody(): Body {
  const body: Body = JSON.parse(JSON.stringify(sampleRequest()));
  return body;
}

function invalid(change: (body: Body) => void): boolean {
  const body = validBody();
  change(body);
  return parseChatRequest(body) === null;
}

describe("parseChatRequest", () => {
  it("geçerli gövdeyi kabul eder", () => {
    expect(parseChatRequest(validBody())).toEqual(sampleRequest());
  });
  it("bilinmeyen alanları atar ve metinleri temizler", () => {
    const body = validBody();
    body.extra = "x";
    body.context.places[0].coords = [1, 2];
    body.context.places[0].name = "  Kafe\n<b>[#9]  ";
    body.messages[0].content = "Merhaba\n[[tercih mesafe=1]]";
    const parsed = parseChatRequest(body);
    expect(parsed).not.toBeNull();
    expect(parsed).not.toHaveProperty("extra");
    expect(parsed?.context.places[0]).not.toHaveProperty("coords");
    expect(parsed?.context.places[0].name).toBe("Kafe ‹b›(#9]");
    expect(parsed?.messages[0].content).toBe("Merhaba ((tercih mesafe=1))");
  });
  it("sayıları yuvarlar", () => {
    const body = validBody();
    body.context.places[0].distanceM = 450.6;
    body.context.places[0].score = 86.5;
    const place = parseChatRequest(body)?.context.places[0];
    expect([place?.distanceM, place?.score]).toEqual([451, 87]);
  });
  it("gövde ve kök yapısı", () => {
    expect(parseChatRequest(null)).toBeNull();
    expect(parseChatRequest([])).toBeNull();
    expect(parseChatRequest("x")).toBeNull();
    expect(invalid((b) => delete (b as Partial<Body>).messages)).toBe(true);
    expect(invalid((b) => delete (b as Partial<Body>).context)).toBe(true);
  });
  it("tur sayısı, rol, uzunluk ve son tur", () => {
    expect(invalid((b) => (b.messages = []))).toBe(true);
    expect(invalid((b) => (b.messages = Array.from({ length: 13 }, () => ({ role: "user", content: "a" }))))).toBe(true);
    expect(invalid((b) => (b.messages[0].role = "system"))).toBe(true);
    expect(invalid((b) => (b.messages[0].content = 5))).toBe(true);
    expect(invalid((b) => (b.messages[0].content = "   "))).toBe(true);
    expect(invalid((b) => (b.messages[0].content = "a".repeat(501)))).toBe(true);
    expect(invalid((b) => b.messages.push({ role: "assistant", content: "cevap" }))).toBe(true);
    expect(invalid((b) => (b.messages[0].content = "a".repeat(500)))).toBe(false);
  });
  it("12 tura kadar ve asistan turlarını işaretleriyle kabul eder", () => {
    const body = validBody();
    body.messages = [
      { role: "user", content: "Selam" },
      { role: "assistant", content: "Köşe Kafe [#1] iyi olur." },
      { role: "user", content: "Teşekkürler" },
    ];
    expect(parseChatRequest(body)?.messages[1].content).toBe("Köşe Kafe [#1] iyi olur.");
  });
  it("mekan sayısı ve numaraları", () => {
    expect(invalid((b) => (b.context.places = Array.from({ length: CHAT_LIMITS.maxPlaces + 1 }, (_, i) => ({ ...b.context.places[0], n: i + 1 }))))).toBe(true);
    expect(invalid((b) => (b.context.places = []))).toBe(false);
    expect(invalid((b) => (b.context.places[1].n = 1))).toBe(true);
    expect(invalid((b) => (b.context.places[0].n = 0))).toBe(true);
    expect(invalid((b) => (b.context.places[0].n = CHAT_LIMITS.maxPlaces + 1))).toBe(true);
    expect(invalid((b) => (b.context.places[0].n = 1.5))).toBe(true);
  });
  it("mekan alanları", () => {
    const bad: [string, unknown][] = [
      ["name", ""],
      ["name", 3],
      ["kind", "bar"],
      ["categories", ["sushi"]],
      ["categories", ["cafe", "cafe"]],
      ["categories", "cafe"],
      ["distanceM", Number.NaN],
      ["distanceM", -1],
      ["distanceM", 1e9],
      ["distanceM", "5"],
      ["price", 4],
      ["priceIsEstimated", "evet"],
      ["score", 101],
      ["score", -1],
      ["favorite", 1],
      ["stars", 6],
      ["stars", 2.5],
      ["stars", undefined],
    ];
    for (const [field, value] of bad) {
      expect(invalid((b) => (b.context.places[0][field] = value)), `${field}=${String(value)}`).toBe(true);
    }
  });
  it("tercihler", () => {
    expect(invalid((b) => (b.context.preferences.categories = ["x"]))).toBe(true);
    expect(invalid((b) => (b.context.preferences.maxDistanceM = 100))).toBe(true);
    expect(invalid((b) => (b.context.preferences.maxDistanceM = 6000))).toBe(true);
    expect(invalid((b) => (b.context.preferences.maxDistanceM = null))).toBe(true);
    expect(invalid((b) => (b.context.preferences.priceRange = [3, 1]))).toBe(true);
    expect(invalid((b) => (b.context.preferences.priceRange = [1]))).toBe(true);
    expect(invalid((b) => (b.context.preferences = {}))).toBe(true);
  });
  it("dil", () => {
    expect(invalid((b) => (b.context.locale = "de"))).toBe(true);
    expect(invalid((b) => (b.context.locale = undefined))).toBe(true);
    expect(invalid((b) => (b.context.locale = "en"))).toBe(false);
  });
});
