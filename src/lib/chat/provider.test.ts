import { describe, expect, it } from "vitest";
import { ProviderError, readLlmConfig, streamChatCompletion, type LlmConfig } from "./provider";

const config: LlmConfig = {
  baseUrl: "https://llm.example/v1",
  apiKey: "test-key",
  model: "qwen-test",
  extraBody: {},
};
const messages = [{ role: "user" as const, content: "selam" }];

function sse(deltas: object[]): string {
  return [...deltas.map((d) => `data: ${JSON.stringify({ choices: [{ delta: d }] })}\n\n`), "data: [DONE]\n\n"].join("");
}

function sseResponse(body: string): Response {
  return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
}

async function collect(iterable: AsyncIterable<string>): Promise<string[]> {
  const out: string[] = [];
  for await (const part of iterable) out.push(part);
  return out;
}

interface Captured {
  url: string;
  body: Record<string, unknown>;
  headers: Headers;
}

function fakeFetch(respond: () => Response, captured: Captured[] = []): typeof fetch {
  return async (input, init) => {
    captured.push({
      url: String(input instanceof Request ? input.url : input),
      body: JSON.parse(String(init?.body)) as Record<string, unknown>,
      headers: new Headers(init?.headers),
    });
    return respond();
  };
}

describe("readLlmConfig", () => {
  const env = { LLM_BASE_URL: " https://x.example/v1 ", LLM_API_KEY: "k", LLM_MODEL: "m" };
  it("üç değişken doluysa yapılandırmayı verir", () => {
    expect(readLlmConfig(env)).toEqual({ baseUrl: "https://x.example/v1", apiKey: "k", model: "m", extraBody: {} });
  });
  it("biri eksik, boş ya da adres geçersizse null", () => {
    expect(readLlmConfig({ ...env, LLM_API_KEY: undefined })).toBeNull();
    expect(readLlmConfig({ ...env, LLM_MODEL: "  " })).toBeNull();
    expect(readLlmConfig({ ...env, LLM_BASE_URL: "adres degil" })).toBeNull();
    expect(readLlmConfig({})).toBeNull();
  });
  it("LLM_EXTRA_BODY yalnızca JSON nesnesiyse okunur", () => {
    expect(readLlmConfig({ ...env, LLM_EXTRA_BODY: '{"enable_thinking":false}' })?.extraBody).toEqual({ enable_thinking: false });
    for (const bad of ["{bozuk", "[1]", "5", "null"]) {
      expect(readLlmConfig({ ...env, LLM_EXTRA_BODY: bad })?.extraBody).toEqual({});
    }
  });
});

describe("streamChatCompletion", () => {
  it("content parçalarını sırayla verir, düşünme alanlarını iletmez", async () => {
    const captured: Captured[] = [];
    const body = sse([{ role: "assistant" }, { reasoning: "gizli" }, { content: "Mer" }, { reasoning_content: "x" }, { content: "haba" }, {}]);
    const parts = await collect(streamChatCompletion(config, messages, { fetch: fakeFetch(() => sseResponse(body), captured) }));
    expect(parts).toEqual(["Mer", "haba"]);
    expect(captured[0].url).toBe("https://llm.example/v1/chat/completions");
    expect(captured[0].headers.get("authorization")).toBe("Bearer test-key");
    expect(captured[0].body).toMatchObject({ model: "qwen-test", stream: true, max_tokens: 700, messages });
    expect(captured[0].body.temperature).toBeLessThanOrEqual(0.5);
  });
  it("LLM_EXTRA_BODY alanlarını ekler ama çekirdek alanları ezmez", async () => {
    const captured: Captured[] = [];
    const extra: LlmConfig = { ...config, extraBody: { enable_thinking: false, model: "kotu", stream: false } };
    await collect(streamChatCompletion(extra, messages, { fetch: fakeFetch(() => sseResponse(sse([{ content: "a" }])), captured) }));
    expect(captured[0].body).toMatchObject({ enable_thinking: false, model: "qwen-test", stream: true });
  });
  it("429 → provider_busy, 500 → provider_error (yeniden deneme yok)", async () => {
    let calls = 0;
    const failing = (status: number) => fakeFetch(() => (calls++, new Response('{"error":{"message":"gizli ayrıntı"}}', { status, headers: { "Content-Type": "application/json" } })));
    await expect(collect(streamChatCompletion(config, messages, { fetch: failing(429) }))).rejects.toMatchObject({ code: "provider_busy" });
    await expect(collect(streamChatCompletion(config, messages, { fetch: failing(500) }))).rejects.toMatchObject({ code: "provider_error" });
    expect(calls).toBe(2);
    await expect(collect(streamChatCompletion(config, messages, { fetch: failing(500) }))).rejects.toBeInstanceOf(ProviderError);
  });
  it("ağ hatası provider_error olur", async () => {
    const broken: typeof fetch = async () => {
      throw new TypeError("fetch failed");
    };
    await expect(collect(streamChatCompletion(config, messages, { fetch: broken }))).rejects.toMatchObject({ code: "provider_error" });
  });
  it("istemci iptal edince akış hatasız biter", async () => {
    const controller = new AbortController();
    const hanging: typeof fetch = (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      });
    const pending = collect(streamChatCompletion(config, messages, { fetch: hanging, signal: controller.signal }));
    controller.abort();
    await expect(pending).resolves.toEqual([]);
  });
  it("zaman aşımı provider_error olur", async () => {
    const hanging: typeof fetch = (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      });
    await expect(collect(streamChatCompletion(config, messages, { fetch: hanging, timeoutMs: 20 }))).rejects.toMatchObject({ code: "provider_error" });
  });
});
