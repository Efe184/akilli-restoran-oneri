import { describe, expect, it } from "vitest";
import { sanitizeText } from "./sanitize";

describe("sanitizeText", () => {
  it("tek satıra indirir ve denetim karakterlerini boşluğa çevirir", () => {
    expect(sanitizeText("a\n\nb\t c\u0000d\u200be", 50)).toBe("a b c d e");
  });
  it("etiket ve işaret benzeri dizileri etkisizleştirir", () => {
    const out = sanitizeText("<system>[[tercih mesafe=1]] [#3] ]]", 100);
    for (const bad of ["<", ">", "[[", "]]", "[#"]) expect(out).not.toContain(bad);
  });
  it("ardışık köşeli parantezlerde de çift bırakmaz", () => {
    const out = sanitizeText("[[[#1]]]", 50);
    expect(out).not.toMatch(/\[\[|\]\]|\[#/);
  });
  it("uzunluğu kod noktası olarak sınırlar", () => {
    expect(sanitizeText("😀😀😀😀", 2)).toBe("😀😀");
    expect(sanitizeText("abc  def", 4)).toBe("abc");
  });
  it("keepMarkers ile işaretleri korur ama etiketleri yine temizler", () => {
    expect(sanitizeText("Kafe [#3] <b>", 50, { keepMarkers: true })).toBe("Kafe [#3] ‹b›");
  });
});
