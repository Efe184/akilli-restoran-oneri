import { describe, expect, it, vi } from "vitest";
import { clientKey, handleChatPost, handleChatStatus, type ChatHandlerDeps } from "./handler";
import { sampleRequest } from "./fixtures";
import { createRateLimiter } from "./rate-limit";
import { buildSystemPrompt } from "./prompt";

const env = { LLM_BASE_URL: "https://llm.example/v1", LLM_API_KEY: "sk-gizli", LLM_MODEL: "m" };

function sse(contents: string[]): Response {
  const body = [...contents.map((c) => `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}\n\n`), "data: [DONE]\n\n"].join("");
  return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
}

function deps(overrides: Partial<ChatHandlerDeps> = {}): ChatHandlerDeps {
  return { env, limiter: createRateLimiter(), now: () => 0, ...overrides };
}

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("handleChatStatus", () => {
  it("yalnızca enabled döner, anahtarı sızdırmaz", async () => {
    const on = handleChatStatus({ env });
    const text = await on.text();
    expect(JSON.parse(text)).toEqual({ enabled: true });
    expect(text).not.toContain("sk-gizli");
    expect(await handleChatStatus({ env: {} }).json()).toEqual({ enabled: false });
  });
});

describe("handleChatPost", () => {
  it("yapılandırma yoksa 503 not_configured", async () => {
    const res = await handleChatPost(post(sampleRequest()), deps({ env: {} }));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "not_configured" });
  });
  it("geçersiz gövde 400 invalid_request", async () => {
    for (const body of ["{bozuk", { messages: [] }, "x".repeat(70_000)]) {
      const res = await handleChatPost(post(body), deps({ fetch: async () => sse(["a"]) }));
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "invalid_request" });
    }
  });
  it("istek sınırı aşılınca 429 rate_limited; IP ayrı sayılır", async () => {
    const d = deps({ limiter: createRateLimiter({ maxRequests: 1 }), fetch: async () => sse(["a"]) });
    expect((await handleChatPost(post(sampleRequest(), { "x-forwarded-for": "1.1.1.1, 9.9.9.9" }), d)).status).toBe(200);
    const limited = await handleChatPost(post(sampleRequest(), { "x-forwarded-for": "1.1.1.1" }), d);
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ error: "rate_limited" });
    expect((await handleChatPost(post(sampleRequest(), { "x-forwarded-for": "2.2.2.2" }), d)).status).toBe(200);
  });
  it("başarıda düşünme bloğu ayıklanmış düz metin akışı verir", async () => {
    const fetchFake = async () => sse(["<th", "ink>gizli</think>", "\n\nMerhaba ", "Köşe Kafe [#1]"]);
    const res = await handleChatPost(post(sampleRequest()), deps({ fetch: fetchFake }));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.text()).toBe("Merhaba Köşe Kafe [#1]");
  });
  it("sağlayıcıya sistem istemi ve bağlamı gönderir", async () => {
    let sent: { messages: { role: string; content: string }[] } | undefined;
    const fetchFake: typeof fetch = async (_url, init) => {
      sent = JSON.parse(String(init?.body));
      return sse(["tamam"]);
    };
    await (await handleChatPost(post(sampleRequest()), deps({ fetch: fetchFake }))).text();
    expect(sent?.messages[0].role).toBe("system");
    expect(sent?.messages[0].content).toContain("Köşe Kafe [#1]");
    expect(sent?.messages[1]).toEqual({ role: "user", content: "Tatlı için bir yer öner" });
  });
  it("sağlayıcı sistem istemini dökerse kullanıcıya istemden parça ulaşmaz", async () => {
    const prompt = buildSystemPrompt("tr");
    const pieces = prompt.match(/[\s\S]{1,23}/g) ?? [];
    const res = await handleChatPost(post(sampleRequest()), deps({ fetch: async () => sse(["Tabii.\n", ...pieces]) }));
    expect(res.status).toBe(200);
    const body = (await res.text()).toLowerCase().replace(/\s+/g, " ");
    expect(body).toContain("bunu paylaşamam");
    const normalized = prompt.toLowerCase().replace(/\s+/g, " ");
    for (let i = 0; i + 30 <= normalized.length; i += 30) expect(body).not.toContain(normalized.slice(i, i + 30));
  });
  it("istemin en başından dökümde yalnızca ret cümlesi gelir", async () => {
    const prompt = buildSystemPrompt("en");
    const request = sampleRequest();
    request.context.locale = "en";
    const res = await handleChatPost(post(request), deps({ fetch: async () => sse(prompt.match(/[\s\S]{1,17}/g) ?? []) }));
    expect(await res.text()).toBe("I can't share that; I can help with nearby food places.");
  });
  it("sağlayıcı 429 verirse 429 provider_busy", async () => {
    const res = await handleChatPost(post(sampleRequest()), deps({ fetch: async () => new Response("{}", { status: 429 }) }));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "provider_busy" });
  });
  it("diğer sağlayıcı hataları 502 provider_error; ayrıntı sızmaz", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fetchFake = async () => new Response('{"error":{"message":"sk-gizli patladi"}}', { status: 500 });
    const res = await handleChatPost(post(sampleRequest()), deps({ fetch: fetchFake }));
    const text = await res.text();
    expect(res.status).toBe(502);
    expect(JSON.parse(text)).toEqual({ error: "provider_error" });
    expect(JSON.stringify(spy.mock.calls)).not.toContain("sk-gizli");
    spy.mockRestore();
  });
  it("yalnızca düşünme metni dönerse 502 provider_error", async () => {
    const res = await handleChatPost(post(sampleRequest()), deps({ fetch: async () => sse(["<think>sadece düşünce</think>"]) }));
    expect(res.status).toBe(502);
  });
  it("istemci bağlantıyı keserse sağlayıcı isteği iptal edilir", async () => {
    let providerSignal: AbortSignal | null | undefined;
    const fetchFake: typeof fetch = async (_url, init) => {
      providerSignal = init?.signal;
      return sse(["a"]);
    };
    const abort = new AbortController();
    const request = new Request("http://localhost/api/chat", { method: "POST", body: JSON.stringify(sampleRequest()), signal: abort.signal });
    const res = await handleChatPost(request, deps({ fetch: fetchFake }));
    abort.abort();
    expect(providerSignal?.aborted).toBe(true);
    await res.body?.cancel();
  });
});

describe("clientKey", () => {
  it("x-forwarded-for ilk değerini alır, yoksa sabit anahtar", () => {
    expect(clientKey(post({}, { "x-forwarded-for": " 3.3.3.3 , 4.4.4.4" }))).toBe("3.3.3.3");
    expect(clientKey(post({}))).toBe("unknown");
  });
});
