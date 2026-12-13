import { describe, expect, it } from "vitest";
import type { ChatSegment } from "@/lib/chat/types";
import type { ScoredPlace } from "@/lib/scoring";
import {
  collapseRetries,
  ERROR_VIEW,
  indexRanked,
  isNearBottom,
  lastUserText,
  mentionedPlaces,
  resolvePlace,
  shouldShowCounter,
} from "./assistant-view";

/** Testte yalnızca kimlik okunur; geri kalan alanlar önemsiz. */
function scored(id: string): ScoredPlace {
  return { place: { id } } as unknown as ScoredPlace;
}

const ranked = [scored("a"), scored("b"), scored("c")];
const byId = indexRanked(ranked);
const placeIds = { 1: "a", 2: "b", 3: "gone" };

describe("resolvePlace", () => {
  it("numarayı mesajın eşlemesiyle o anki listedeki mekana çözer", () => {
    expect(resolvePlace(2, placeIds, byId)?.place.id).toBe("b");
  });

  it("eşlemede olmayan numara ya da artık listede olmayan mekan çözülmez", () => {
    expect(resolvePlace(9, placeIds, byId)).toBeNull();
    expect(resolvePlace(3, placeIds, byId)).toBeNull();
  });
});

describe("mentionedPlaces", () => {
  it("çözülen mekanları ilk anılış sırasıyla, tekrarsız verir", () => {
    const segments: ChatSegment[] = [
      { type: "text", text: "x" },
      { type: "place", n: 2 },
      { type: "place", n: 3 },
      { type: "place", n: 1 },
      { type: "place", n: 2 },
      { type: "proposal", patch: { maxDistanceM: 3000 } },
    ];
    expect(mentionedPlaces(segments, placeIds, byId).map((s) => s.place.id)).toEqual(["b", "a"]);
  });

  it("işaret yoksa boş", () => {
    expect(mentionedPlaces([{ type: "text", text: "merhaba" }], placeIds, byId)).toEqual([]);
  });
});

describe("ERROR_VIEW", () => {
  it("geçici hatalarda tekrar denenebilir, geçersiz istekte ve kapalı asistanda denenemez", () => {
    expect(ERROR_VIEW.provider_busy.retry).toBe(true);
    expect(ERROR_VIEW.rate_limited.retry).toBe(true);
    expect(ERROR_VIEW.network_error.retry).toBe(true);
    expect(ERROR_VIEW.provider_error.retry).toBe(true);
    expect(ERROR_VIEW.invalid_request.retry).toBe(false);
    expect(ERROR_VIEW.not_configured.retry).toBe(false);
  });
});

describe("lastUserText", () => {
  it("en son kullanıcı mesajını bulur", () => {
    expect(
      lastUserText([
        { role: "user", content: "ilk" },
        { role: "assistant", content: "cevap" },
        { role: "user", content: "son" },
        { role: "assistant", content: "" },
      ]),
    ).toBe("son");
  });

  it("kullanıcı mesajı yoksa null", () => {
    expect(lastUserText([])).toBeNull();
  });
});

describe("isNearBottom", () => {
  it("alttan eşik kadar yakınsa en altta sayılır", () => {
    expect(isNearBottom({ scrollTop: 560, clientHeight: 400, scrollHeight: 1000 })).toBe(true);
    expect(isNearBottom({ scrollTop: 500, clientHeight: 400, scrollHeight: 1000 })).toBe(false);
  });

  it("kaydırılacak içerik yoksa en alttadır", () => {
    expect(isNearBottom({ scrollTop: 0, clientHeight: 400, scrollHeight: 300 })).toBe(true);
  });
});

describe("shouldShowCounter", () => {
  it("sınırın %80'ine yaklaşınca görünür", () => {
    expect(shouldShowCounter(399, 500)).toBe(false);
    expect(shouldShowCounter(400, 500)).toBe(true);
    expect(shouldShowCounter(500, 500)).toBe(true);
  });
});

describe("collapseRetries", () => {
  const user = (content: string) => ({ role: "user" as const, content, status: "done" });
  const failed = { role: "assistant" as const, content: "", status: "error" };
  const reply = (content: string) => ({ role: "assistant" as const, content, status: "done" });

  it("cevapsız düşüp aynı metinle yeniden gönderilen mesajı bir kez gösterir", () => {
    const messages = [user("a"), failed, user("a"), failed, user("a"), reply("tamam")];
    expect(collapseRetries(messages)).toEqual([failed, failed, user("a"), reply("tamam")]);
  });

  it("metni yarıda kalan yanıtı ve farklı metinli yeni mesajı korur", () => {
    const partial = { role: "assistant" as const, content: "yarım", status: "error" };
    expect(collapseRetries([user("a"), partial, user("a")])).toHaveLength(3);
    expect(collapseRetries([user("a"), failed, user("b")])).toHaveLength(3);
  });
});
