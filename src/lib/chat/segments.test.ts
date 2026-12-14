import { describe, expect, it } from "vitest";
import { parseSegments } from "./segments";
import { CHAT_LIMITS } from "./types";

const text = (t: string) => ({ type: "text", text: t });
const place = (n: number) => ({ type: "place", n });

describe("parseSegments: işaretler", () => {
  it("düz metin, mekan ve teklifi sırayla ayırır", () => {
    expect(parseSegments("Şunu dene [#7] çok yakın. [[tercih mesafe=3000]]")).toEqual([
      text("Şunu dene "),
      place(7),
      text(" çok yakın."),
      { type: "proposal", patch: { maxDistanceM: 3000 } },
    ]);
  });

  it("işaret içindeki sapmaları kabul eder", () => {
    expect(parseSegments("[# 7]")).toEqual([place(7)]);
    expect(parseSegments("[#7.]")).toEqual([place(7)]);
    expect(parseSegments("[ #7 ]")).toEqual([place(7)]);
    expect(parseSegments("[#7, #8]")).toEqual([place(7), place(8)]);
    expect(parseSegments("[[Tercih Mesafe=3000]]")).toEqual([
      { type: "proposal", patch: { maxDistanceM: 3000 } },
    ]);
    expect(parseSegments("[[  TERCIH:  fiyat=1-2  ]]")).toEqual([
      { type: "proposal", patch: { priceRange: [1, 2] } },
    ]);
  });

  it("anlaşılmayan işaretleri metinden çıkarır", () => {
    expect(parseSegments("a [#abc] b")).toEqual([text("a b")]);
    expect(parseSegments(`a [#0] b [#${CHAT_LIMITS.maxPlaces + 1}] c`)).toEqual([text("a b c")]);
    expect(parseSegments("a [[tercih mesafe=uzak]] b")).toEqual([text("a b")]);
    expect(parseSegments("a [[bilinmeyen x=1]] b")).toEqual([text("a b")]);
    expect(parseSegments("a [[tercih fiyat=9]]")).toEqual([text("a")]);
  });

  it("yarım kalan işareti son metinde atar", () => {
    expect(parseSegments("selam [[tercih mesafe=30")).toEqual([text("selam")]);
    expect(parseSegments("selam [#1")).toEqual([text("selam")]);
  });

  it("aynı teklif tekrar ederse ve birden çok teklif varsa yalnızca ilk geçerli kalır", () => {
    const result = parseSegments("[[tercih mesafe=3000]] ve [[tercih mesafe=3000]] ve [[tercih fiyat=1]]");
    expect(result.filter((s) => s.type === "proposal")).toEqual([
      { type: "proposal", patch: { maxDistanceM: 3000 } },
    ]);
  });

  it("geçersiz teklif sonraki geçerli teklifi engellemez", () => {
    const result = parseSegments("[[tercih fiyat=9]] [[tercih fiyat=2]]");
    expect(result).toEqual([{ type: "proposal", patch: { priceRange: [2, 2] } }]);
  });
});

describe("parseSegments: boşluk", () => {
  it("çift boşluk ve noktalama öncesi boşluk oluşmaz", () => {
    expect(parseSegments("Dene  [[tercih mesafe=2000]] .")).toEqual([
      text("Dene"),
      { type: "proposal", patch: { maxDistanceM: 2000 } },
      text("."),
    ]);
    expect(parseSegments("a  [#99]  b ,c")).toEqual([text("a b,c")]);
  });

  it("metin başı ve sonu kırpılır", () => {
    expect(parseSegments("  merhaba \n")).toEqual([text("merhaba")]);
  });
});

describe("parseSegments: Markdown", () => {
  it("kalın, başlık ve madde imlerini düz metne indirger, işaretleri korur", () => {
    const input = "## Öneriler\n- **Kafe** [#1]\n* Pasta [#2]\n1. Çay [#3]";
    expect(parseSegments(input)).toEqual([
      text("Öneriler\nKafe "),
      place(1),
      text("\nPasta "),
      place(2),
      text("\nÇay "),
      place(3),
    ]);
  });

  it("ardışık boş satırları teke indirir", () => {
    expect(parseSegments("a\n\n\n\n\nb")).toEqual([text("a\n\nb")]);
  });
});

describe("parseSegments: akış", () => {
  const FULL =
    "## Öneri\n**Şunu** dene [#7] ve [# 12]. Kafe [[Tercih mesafe=3km kategoriler=cafe,dessert]]\n- son [#3]";

  it("karakter karakter beslenince hiçbir ara durumda ham işaret görünmez", () => {
    for (let i = 0; i <= FULL.length; i++) {
      const visible = parseSegments(FULL.slice(0, i), { streaming: true })
        .filter((s) => s.type === "text")
        .map((s) => (s.type === "text" ? s.text : ""))
        .join("|");
      expect(visible, `önek ${i}: ${FULL.slice(0, i)}`).not.toMatch(/[[\]#*]|tercih|mesafe/i);
    }
  });

  it("yarım işaret başlangıçları eklenmez", () => {
    for (const tail of ["[", "[#", "[#1", "[[", "[[tercih mes", "[[tercih mesafe=3000]"]) {
      expect(parseSegments(`Merhaba ${tail}`, { streaming: true })).toEqual([text("Merhaba")]);
    }
  });

  it("işaret tamamlanınca parçaya dönüşür", () => {
    expect(parseSegments("Merhaba [#1]", { streaming: true })).toEqual([text("Merhaba "), place(1)]);
  });

  it("sondaki tek yıldız akışta gizlenir", () => {
    expect(parseSegments("kalın *", { streaming: true })).toEqual([text("kalın")]);
  });
});
