import { describe, expect, it } from "vitest";
import { createThinkFilter } from "./think-filter";

function run(chunks: string[]): string {
  const filter = createThinkFilter();
  return chunks.map((c) => filter.push(c)).join("") + filter.flush();
}

describe("createThinkFilter", () => {
  it("blok olmayan metni aynen geçirir", () => {
    expect(run(["Merhaba ", "dünya"])).toBe("Merhaba dünya");
  });
  it("blok dışındaki metni gecikmeden verir", () => {
    const filter = createThinkFilter();
    expect(filter.push("Merhaba")).toBe("Merhaba");
  });
  it("bloğu ve ardındaki boşlukları ayıklar", () => {
    expect(run(["<think>düşünce</think>\n\nCevap"])).toBe("Cevap");
  });
  it("bölünmüş etiketlerde çalışır", () => {
    expect(run(["<th", "ink>iç", " metin</th", "ink>\n", "Cevap"])).toBe("Cevap");
    expect(run(["Önce <", "think>x</think>", " sonra"])).toBe("Önce sonra");
  });
  it("birden çok bloğu ayıklar", () => {
    expect(run(["<think>a</think>Bir <think>b</think> iki"])).toBe("Bir iki");
  });
  it("kapanmamış bloğu atar", () => {
    expect(run(["Cevap <think>yarım kalan"])).toBe("Cevap ");
  });
  it("etiket olmayan '<' ile başlayan metni kaybetmez", () => {
    expect(run(["a <", "b"])).toBe("a <b");
    expect(run(["son <th"])).toBe("son <th");
  });
  it("karakter karakter gelen girdide aynı sonucu verir", () => {
    const text = "<think>gizli</think>\nGörünen [#2]";
    expect(run(Array.from(text))).toBe("Görünen [#2]");
  });
});
