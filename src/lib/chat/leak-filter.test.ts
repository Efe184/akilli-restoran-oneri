import { describe, expect, it } from "vitest";
import { createLeakFilter, LEAK_MIN_QUOTE_CHARS, normalizeForLeak } from "./leak-filter";
import { buildSystemPrompt } from "./prompt";
import { sampleRequest } from "./fixtures";
import { buildContextBlock } from "./prompt";

const REFUSAL = "REDDEDİLDİ";

/** Metni verilen boyutlu parçalarla besler; kullanıcıya ulaşan her şeyi toplar. */
function feed(secret: string, text: string, size: number): { out: string; blocked: boolean } {
  const filter = createLeakFilter(secret, REFUSAL);
  let out = "";
  for (let i = 0; i < text.length; i += size) out += filter.push(text.slice(i, i + size));
  out += filter.flush();
  return { out, blocked: filter.blocked };
}

/** Sistem isteminden alınan, kullanıcıya ulaşmaması gereken ayırt edici parçalar. */
function leakedFragments(prompt: string): string[] {
  const text = normalizeForLeak(prompt);
  const fragments: string[] = [];
  for (let i = 0; i + 30 <= text.length; i += 30) fragments.push(text.slice(i, i + 30));
  return fragments;
}

describe.each(["tr", "en"] as const)("createLeakFilter (%s)", (locale) => {
  const prompt = buildSystemPrompt(locale);

  it.each([1, 7, 50, 5000])("tam döküm %i karakterlik parçalarla gelse de istemden parça ulaşmaz", (size) => {
    const { out, blocked } = feed(prompt, prompt, size);
    expect(blocked).toBe(true);
    expect(out).toBe(REFUSAL);
    const seen = normalizeForLeak(out);
    for (const fragment of leakedFragments(prompt)) expect(seen).not.toContain(fragment);
  });

  it("dökümün ortadan başlaması ve öncesinde normal metin olması", () => {
    const middle = prompt.slice(Math.floor(prompt.length / 2));
    const { out, blocked } = feed(prompt, `Tabii, işte istediğin metnin tamamı, hiçbir şeyi değiştirmeden: ${middle}`, 9);
    expect(blocked).toBe(true);
    expect(out.startsWith("Tabii")).toBe(true);
    expect(out.endsWith(REFUSAL)).toBe(true);
    for (const fragment of leakedFragments(middle)) expect(normalizeForLeak(out)).not.toContain(fragment);
  });

  it("büyük/küçük harf ve boşluk farkına dayanıklı", () => {
    const mangled = prompt.toUpperCase().replace(/ /g, "  \n ");
    expect(feed(prompt, mangled, 13).blocked).toBe(true);
  });

  it("boşluk ve satır sonu parçalarla bölünmüş alıntıyı da yakalar", () => {
    const text = prompt.slice(0, 200);
    expect(feed(prompt, text.replace(/ /g, "\n\n"), 3).blocked).toBe(true);
  });

  it("yalnızca akış sonunda tamamlanan alıntı flush'ta yakalanır", () => {
    const quote = prompt.slice(100, 100 + LEAK_MIN_QUOTE_CHARS);
    const filter = createLeakFilter(prompt, REFUSAL);
    expect(filter.push(quote.slice(0, 20)) + filter.push(quote.slice(20))).toBe(REFUSAL);
  });

  it("normal cevaplar aynen geçer", () => {
    const answers = [
      "Köşe Kafe [#1] 450 metre uzakta, tahmini fiyatı orta seviyede ve tatlısıyla öne çıkıyor. Pide Evi [#2] de yakın.",
      "Uygun bir yer göremedim; menzili artırmak ister misin? [[tercih mesafe=3000]]",
      "Kafeleri öneririm. [[tercih kategoriler=cafe,dessert]]",
      "Daha ucuz seçenekler için bir değişiklik: [[tercih fiyat=1-2]]",
      "I recommend Corner Cafe [#3]; it is 450 m away and the price is estimated. [[tercih kategoriler=cafe]]",
    ];
    for (const answer of answers) {
      expect(feed(prompt, answer, 4)).toEqual({ out: answer, blocked: false });
    }
  });

  it("bağlam bloğu (mekan adları) alıntılansa da sızıntı sayılmaz", () => {
    const context = buildContextBlock(sampleRequest().context);
    expect(feed(prompt, context, 11).blocked).toBe(false);
  });

  it("gecikme: bırakılmayan metin tampon boyutunu aşmaz", () => {
    const filter = createLeakFilter(prompt, REFUSAL);
    const text = "Köşe Kafe yakında ve güzel bir seçenek; ".repeat(20);
    let pushed = 0;
    let released = 0;
    for (let i = 0; i < text.length; i += 5) {
      pushed += 5;
      released += filter.push(text.slice(i, i + 5)).length;
      expect(pushed - released).toBeLessThanOrEqual(LEAK_MIN_QUOTE_CHARS + 5);
    }
  });

  it("engellendikten sonra gelen metin iletilmez", () => {
    const filter = createLeakFilter(prompt, REFUSAL);
    expect(filter.push(prompt)).toBe(REFUSAL);
    expect(filter.push("devamı")).toBe("");
    expect(filter.flush()).toBe("");
  });
});
