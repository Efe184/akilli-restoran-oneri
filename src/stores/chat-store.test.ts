import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PREFERENCES } from "@/lib/preferences";
import type { ScoredPlace } from "@/lib/scoring";
import { CHAT_ERROR_CODES, CHAT_LIMITS, type ChatRequest } from "@/lib/chat/types";
import { buildTurns, useChatStore, type ChatMessage, type ChatSnapshot } from "./chat-store";

const encoder = new TextEncoder();

function scored(i: number): ScoredPlace {
  return {
    place: {
      id: `node/${i}`,
      name: `Mekan ${i}`,
      kind: "cafe",
      categories: ["cafe"],
      position: { lat: 41, lon: 29 },
      address: null,
      estimatedPrice: 1,
      openingHours: null,
      phone: null,
      website: null,
    },
    distanceM: 100 * i,
    score: 70,
    breakdown: { category: 1, distance: 1, price: 1, history: 0.5 },
    reasons: [],
    price: 1,
    priceIsEstimated: true,
  };
}

function snapshot(count = 2): ChatSnapshot {
  return {
    ranked: Array.from({ length: count }, (_, i) => scored(i + 1)),
    preferences: DEFAULT_PREFERENCES,
    userData: { favorites: {}, ratings: {} },
    locale: "tr",
  };
}

/** Parçaları elle beslenen sahte yanıt gövdesi. */
function controlledStream() {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
  });
  return {
    response: new Response(stream),
    // İptal edilmiş akışa geç gelen parça sunucunun artık dinlenmeyen yazısıdır; yutulur.
    push: (chunk: string | Uint8Array) => {
      try {
        controller.enqueue(typeof chunk === "string" ? encoder.encode(chunk) : chunk);
      } catch {
        // akış kapandı
      }
    },
    close: () => {
      try {
        controller.close();
      } catch {
        // akış kapandı
      }
    },
  };
}

function streamOf(...chunks: (string | Uint8Array)[]): Response {
  const s = controlledStream();
  chunks.forEach(s.push);
  s.close();
  return s.response;
}

const state = () => useChatStore.getState();
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function lastRequest(fetchMock: ReturnType<typeof vi.fn>): ChatRequest {
  const call = fetchMock.mock.calls.at(-1);
  return JSON.parse((call?.[1] as RequestInit).body as string) as ChatRequest;
}

beforeEach(() => {
  useChatStore.getState().clear();
  useChatStore.setState({ availability: "unknown" });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("chat-store send", () => {
  it("parçaları asistan mesajında biriktirir ve placeIds'i o anki bağlamdan alır", async () => {
    const fetchMock = vi.fn().mockResolvedValue(streamOf("Merhaba ", "dünya [#1]"));
    vi.stubGlobal("fetch", fetchMock);
    await state().send("  kafe öner  ", snapshot());

    const [user, assistant] = state().messages;
    expect(user).toMatchObject({ role: "user", content: "kafe öner", status: "done" });
    expect(assistant).toMatchObject({
      role: "assistant",
      content: "Merhaba dünya [#1]",
      status: "done",
      placeIds: { 1: "node/1", 2: "node/2" },
    });
    expect(state()).toMatchObject({ status: "idle", error: null });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/chat");
    expect(JSON.stringify(lastRequest(fetchMock))).not.toContain("node/");
  });

  it("akış sırasında durum 'streaming' olur", async () => {
    const stream = controlledStream();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(stream.response));
    const pending = state().send("selam", snapshot());
    await flush();
    expect(state().status).toBe("sending");
    stream.push("ilk");
    await flush();
    expect(state().status).toBe("streaming");
    expect(state().messages[1]).toMatchObject({ content: "ilk", status: "streaming" });
    stream.close();
    await pending;
    expect(state().status).toBe("idle");
  });

  it("parçalar arasında bölünen çok baytlı karakterleri bozmaz", async () => {
    const bytes = encoder.encode("şğüİ çay");
    const chunks = Array.from(bytes, (b) => new Uint8Array([b]));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(streamOf(...chunks)));
    await state().send("selam", snapshot());
    expect(state().messages[1].content).toBe("şğüİ çay");
  });

  it("boş ya da yalnızca boşluk olan metinde hiçbir şey yapmaz", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await state().send("   ", snapshot());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state().messages).toEqual([]);
  });

  it("metni maxMessageChars ile sınırlar", async () => {
    const fetchMock = vi.fn().mockResolvedValue(streamOf("ok"));
    vi.stubGlobal("fetch", fetchMock);
    await state().send("a".repeat(CHAT_LIMITS.maxMessageChars + 100), snapshot());
    expect(state().messages[0].content).toHaveLength(CHAT_LIMITS.maxMessageChars);
  });

  it.each(CHAT_ERROR_CODES)("HTTP hatasındaki %s kodunu error alanına yazar", async (code) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error: code }, { status: 502 })));
    await state().send("selam", snapshot());
    expect(state()).toMatchObject({ status: "idle", error: code });
    expect(state().messages[1].status).toBe("error");
  });

  it("tanınmayan ya da JSON olmayan hata gövdesini provider_error sayar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error: "garip" }, { status: 500 })));
    await state().send("bir", snapshot());
    expect(state().error).toBe("provider_error");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>", { status: 500 })));
    await state().send("iki", snapshot());
    expect(state().error).toBe("provider_error");
  });

  it("ağ hatasını network_error yapar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("failed")));
    await state().send("selam", snapshot());
    expect(state()).toMatchObject({ status: "idle", error: "network_error" });
    expect(state().messages[1].status).toBe("error");
  });

  it("akış ortasında kopma network_error olur, gelen metin kalır", async () => {
    const broken = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(encoder.encode("yarım"));
        c.error(new TypeError("reset"));
      },
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(broken)));
    await state().send("selam", snapshot());
    expect(state().error).toBe("network_error");
    expect(state().messages[1]).toMatchObject({ status: "error" });
  });

  it("hiç metin üretmeden biten akışı hata sayar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(streamOf()));
    await state().send("selam", snapshot());
    expect(state()).toMatchObject({ status: "idle", error: "provider_error" });
    expect(state().messages[1].status).toBe("error");
  });

  it("süren istek varken yeni send yok sayılır", async () => {
    const stream = controlledStream();
    const fetchMock = vi.fn().mockResolvedValue(stream.response);
    vi.stubGlobal("fetch", fetchMock);
    const first = state().send("bir", snapshot());
    await flush();
    await state().send("iki", snapshot());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(state().messages).toHaveLength(2);
    stream.push("tamam");
    stream.close();
    await first;
    expect(state().messages[1].content).toBe("tamam");
  });

  it("hata sonrası yeni send hatayı temizler", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("x")));
    await state().send("bir", snapshot());
    expect(state().error).toBe("network_error");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(streamOf("iyi")));
    await state().send("iki", snapshot());
    expect(state().error).toBeNull();
  });
});

describe("chat-store stop ve clear", () => {
  it("stop gelen metni korur, mesajı stopped yapar ve hata saymaz", async () => {
    const stream = controlledStream();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(stream.response));
    const pending = state().send("selam", snapshot());
    await flush();
    stream.push("yarım ");
    await flush();
    state().stop();
    await pending;
    expect(state()).toMatchObject({ status: "idle", error: null });
    expect(state().messages[1]).toMatchObject({ content: "yarım ", status: "stopped" });
  });

  it("durdurulan isteğin geç parçaları yeni mesajı ezmez", async () => {
    const old = controlledStream();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(old.response));
    const first = state().send("bir", snapshot());
    await flush();
    state().stop();

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(streamOf("yeni cevap")));
    await state().send("iki", snapshot());

    old.push("ESKİ");
    old.close();
    await first;
    expect(state().messages).toHaveLength(4);
    expect(state().messages[1]).toMatchObject({ content: "", status: "stopped" });
    expect(state().messages[3]).toMatchObject({ content: "yeni cevap", status: "done" });
    expect(state().status).toBe("idle");
  });

  it("stop yok sayılır istek yokken; clear konuşmayı ve isteği temizler", async () => {
    state().stop();
    expect(state().status).toBe("idle");

    const stream = controlledStream();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(stream.response));
    const pending = state().send("selam", snapshot());
    await flush();
    state().clear();
    stream.push("geç");
    stream.close();
    await pending;
    expect(state()).toMatchObject({ messages: [], status: "idle", error: null });
  });
});

describe("chat-store geçmiş", () => {
  it("hatalı ve boş asistan mesajlarını göndermez, son maxTurns turu alır ve kullanıcıyla başlar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("x")));
    await state().send("hatalı soru", snapshot());

    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(streamOf("cevap")));
    vi.stubGlobal("fetch", fetchMock);
    await state().send("tek", snapshot());
    // Cevapsız düşen önceki soru ardışık kullanıcı turu olarak teke iner.
    expect(lastRequest(fetchMock).messages).toEqual([{ role: "user", content: "tek" }]);

    for (let i = 0; i < 10; i++) await state().send(`soru ${i}`, snapshot());
    const turns = lastRequest(fetchMock).messages;
    expect(turns.length).toBeLessThanOrEqual(CHAT_LIMITS.maxTurns);
    expect(turns[0].role).toBe("user");
    expect(turns.at(-1)).toEqual({ role: "user", content: "soru 9" });
  });

  it("baştaki asistan turu kırpmada düşer", async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(streamOf("c")));
    vi.stubGlobal("fetch", fetchMock);
    for (let i = 0; i < 7; i++) await state().send(`s${i}`, snapshot());
    // 7 kullanıcı + 6 asistan + yeni kullanıcı = 14 tur; son 12 asistanla başlar, o düşer.
    const turns = lastRequest(fetchMock).messages;
    expect(turns).toHaveLength(11);
    expect(turns[0].role).toBe("user");
  });

  it("eski mesajın placeIds'i liste değişse de sabit kalır", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(() => Promise.resolve(streamOf("[#1]"))));
    await state().send("bir", snapshot(2));
    const changed = snapshot(1);
    changed.ranked = [scored(9)];
    await state().send("iki", changed);
    expect(state().messages[1].placeIds[1]).toBe("node/1");
    expect(state().messages[3].placeIds).toEqual({ 1: "node/9" });
  });
});

describe("chat-store checkAvailability", () => {
  it("enabled ve disabled durumlarını yazar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ enabled: true })));
    await state().checkAvailability();
    expect(state().availability).toBe("enabled");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ enabled: false })));
    await state().checkAvailability();
    expect(state().availability).toBe("disabled");
  });

  it("ağ hatasında ya da bozuk yanıtta unknown kalır ve tekrar denenebilir", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("x")));
    await state().checkAvailability();
    expect(state().availability).toBe("unknown");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("x", { status: 500 })));
    await state().checkAvailability();
    expect(state().availability).toBe("unknown");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ nope: 1 })));
    await state().checkAvailability();
    expect(state().availability).toBe("unknown");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ enabled: true })));
    await state().checkAvailability();
    expect(state().availability).toBe("enabled");
  });

  it("eşzamanlı çağrılar tek istek yapar", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ enabled: true }));
    vi.stubGlobal("fetch", fetchMock);
    await Promise.all([state().checkAvailability(), state().checkAvailability()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("chat-store retry", () => {
  it("başarısız turu silip aynı soruyu yeniden gönderir; kullanıcı mesajı çoğalmaz", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error: "provider_error" }, { status: 500 })));
    await state().send("500 dene", snapshot());
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(streamOf("iyi")));
    await state().retry(snapshot());
    expect(state().messages.map((m) => [m.role, m.content, m.status])).toEqual([
      ["user", "500 dene", "done"],
      ["assistant", "iyi", "done"],
    ]);
    expect(state().error).toBeNull();
  });

  it("yarım metinli hata ve durdurulmuş cevabı silip yeniden gönderir", async () => {
    let pulls = 0;
    const broken = new ReadableStream<Uint8Array>({
      pull(c) {
        if (pulls++ === 0) c.enqueue(encoder.encode("yarım"));
        else c.error(new TypeError("reset"));
      },
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(broken)));
    await state().send("soru", snapshot());
    expect(state().messages[1]).toMatchObject({ content: "yarım", status: "error" });

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(streamOf("tam")));
    await state().retry(snapshot());
    expect(state().messages.map((m) => m.content)).toEqual(["soru", "tam"]);

    // Durdurulmuş cevap için de aynı.
    useChatStore.setState({
      messages: state().messages.map((m) => (m.role === "assistant" ? { ...m, content: "ya", status: "stopped" } : m)),
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(streamOf("bitti")));
    await state().retry(snapshot());
    expect(state().messages.map((m) => m.content)).toEqual(["soru", "bitti"]);
  });

  it("denenecek bir şey yokken ya da istek sürerken etkisizdir", async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(streamOf("cevap")));
    vi.stubGlobal("fetch", fetchMock);
    await state().retry(snapshot());
    expect(fetchMock).not.toHaveBeenCalled();

    await state().send("soru", snapshot());
    await state().retry(snapshot()); // son cevap başarılı
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(state().messages).toHaveLength(2);

    useChatStore.setState({
      messages: state().messages.map((m) => (m.role === "assistant" ? { ...m, status: "error" as const } : m)),
    });
    const stream = controlledStream();
    fetchMock.mockResolvedValueOnce(stream.response);
    const first = state().retry(snapshot());
    await flush();
    await state().retry(snapshot()); // süren istek varken yok sayılır
    expect(fetchMock).toHaveBeenCalledTimes(2);
    stream.push("x");
    stream.close();
    await first;
  });

  it("üst üste başarısız denemelerden sonra modele tek kullanıcı turu gider", async () => {
    const errorFetch = vi.fn().mockImplementation(() => Promise.resolve(Response.json({ error: "provider_error" }, { status: 500 })));
    vi.stubGlobal("fetch", errorFetch);
    await state().send("500 dene", snapshot());
    for (let i = 0; i < 3; i++) await state().retry(snapshot());
    expect(state().messages).toHaveLength(2);
    expect(lastRequest(errorFetch).messages).toEqual([{ role: "user", content: "500 dene" }]);
  });
});

describe("buildTurns", () => {
  const msg = (role: "user" | "assistant", content: string, status: ChatMessage["status"] = "done"): ChatMessage => ({
    id: content,
    role,
    content,
    placeIds: {},
    status,
  });

  it("araya cevap girmemiş ardışık kullanıcı mesajlarından yalnızca sonuncusunu bırakır", () => {
    const history = [msg("user", "a"), msg("assistant", "", "error"), msg("user", "a"), msg("assistant", "", "error")];
    expect(buildTurns(history, "a")).toEqual([{ role: "user", content: "a" }]);
  });

  it("cevaplanmış turları korur", () => {
    const history = [msg("user", "a"), msg("assistant", "A"), msg("user", "b"), msg("assistant", "", "error")];
    expect(buildTurns(history, "c")).toEqual([
      { role: "user", content: "a" },
      { role: "assistant", content: "A" },
      { role: "user", content: "c" },
    ]);
  });
});
