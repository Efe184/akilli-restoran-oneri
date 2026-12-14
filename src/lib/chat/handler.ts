import { createLeakFilter, LEAK_REFUSAL } from "./leak-filter";
import { buildMessages, buildSystemPrompt } from "./prompt";
import {
  ProviderError,
  readLlmConfig,
  streamChatCompletion,
  type LlmConfig,
} from "./provider";
import { createRateLimiter, type RateLimiter } from "./rate-limit";
import { parseChatRequest } from "./request";
import { createThinkFilter } from "./think-filter";
import type { ChatErrorCode, ChatErrorResponse, ChatStatusResponse } from "./types";

/** Geçerli bir gövde bunun çok altındadır (en çok CHAT_LIMITS.maxPlaces mekan, CHAT_LIMITS.maxTurns tur); aşırı büyük gövde okunmadan reddedilir. */
const MAX_BODY_CHARS = 64_000;
const UNKNOWN_CLIENT_KEY = "unknown";
const MAX_CLIENT_KEY_CHARS = 64;

export interface ChatHandlerDeps {
  env: Record<string, string | undefined>;
  limiter: RateLimiter;
  now: () => number;
  /** Testlerde sağlayıcı çağrısını sahteler. */
  fetch?: typeof fetch;
}

const STATUS_BY_CODE: Partial<Record<ChatErrorCode, number>> = {
  not_configured: 503,
  invalid_request: 400,
  rate_limited: 429,
  provider_busy: 429,
  provider_error: 502,
};

function errorResponse(code: ChatErrorCode, headers: Record<string, string> = {}): Response {
  const body: ChatErrorResponse = { error: code };
  return Response.json(body, {
    status: STATUS_BY_CODE[code] ?? 500,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

/** Proxy zincirinde ilk değer istemcidir; başlık yoksa tüm istekler tek anahtarı paylaşır. */
export function clientKey(request: Request): string {
  const first = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first ? first.slice(0, MAX_CLIENT_KEY_CHARS) : UNKNOWN_CLIENT_KEY;
}

export function handleChatStatus(deps: Pick<ChatHandlerDeps, "env">): Response {
  const body: ChatStatusResponse = { enabled: readLlmConfig(deps.env) !== null };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}

async function readJson(request: Request): Promise<unknown> {
  try {
    const text = await request.text();
    return text.length > MAX_BODY_CHARS ? null : (JSON.parse(text) as unknown);
  } catch {
    return null;
  }
}

/**
 * Akış başlamadan önceki hatalar JSON yanıtı olur: ilk görünür metin gelene kadar beklenir.
 * Düşünme bloğundan önce boş çıktı veren sağlayıcı da bu aşamada yakalanır.
 */
async function startReply(config: LlmConfig, request: Request, deps: ChatHandlerDeps, body: unknown) {
  const parsed = parseChatRequest(body);
  if (!parsed) return errorResponse("invalid_request");

  const upstream = new AbortController();
  // İstemci bağlantıyı keserse sağlayıcı isteği de iptal edilir.
  request.signal.addEventListener("abort", () => upstream.abort(), { once: true });

  const source = streamChatCompletion(config, buildMessages(parsed), {
    signal: upstream.signal,
    fetch: deps.fetch,
  });
  const filter = createThinkFilter();
  // Düşünme süzgecinden sonra uygulanır: sistem istemi alıntısı kullanıcıya hiç ulaşmasın.
  const { locale } = parsed.context;
  const leak = createLeakFilter(buildSystemPrompt(locale), LEAK_REFUSAL[locale]);
  const encoder = new TextEncoder();

  /** Süzgeçlerden geçmiş bir sonraki boş olmayan metin; akış bittiyse ya da sızıntı kesildiyse null. */
  async function nextText(): Promise<string | null> {
    for (;;) {
      if (leak.blocked) return null;
      const next = await source.next();
      if (next.done) {
        const rest = leak.push(filter.flush()) + leak.flush();
        return rest || null;
      }
      const text = leak.push(filter.push(next.value));
      // Sızıntı bulundu: ret cümlesi gider, sağlayıcıdan gerisi beklenmez.
      if (leak.blocked) upstream.abort();
      if (text) return text;
    }
  }

  let first: string | null;
  try {
    first = await nextText();
  } catch (error) {
    upstream.abort();
    const code = error instanceof ProviderError ? error.code : "provider_error";
    // Yalnızca hata türü loglanır; sağlayıcı mesajı ve anahtar loga girmez.
    console.error("[api/chat] sağlayıcı hatası:", code);
    return errorResponse(code, code === "provider_busy" ? { "Retry-After": "30" } : {});
  }
  if (first === null) return errorResponse("provider_error");

  let pending: string | null = first;
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const text = pending ?? (await nextText());
        pending = null;
        if (text === null) controller.close();
        else controller.enqueue(encoder.encode(text));
      } catch {
        // Akış başladıktan sonraki hata: durum kodu artık değişemez, akış kapatılır.
        console.error("[api/chat] akış yarıda kesildi");
        upstream.abort();
        controller.close();
      }
    },
    cancel() {
      upstream.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function handleChatPost(request: Request, deps: ChatHandlerDeps): Promise<Response> {
  const config = readLlmConfig(deps.env);
  if (!config) return errorResponse("not_configured");

  const limit = deps.limiter.check(clientKey(request), deps.now());
  if (!limit.allowed) {
    return errorResponse("rate_limited", {
      "Retry-After": String(Math.ceil(limit.retryAfterMs / 1_000)),
    });
  }

  return startReply(config, request, deps, await readJson(request));
}

/** Süreç ömrünce tek sınırlayıcı; rota dosyası bunu kullanır. */
export const sharedLimiter = createRateLimiter();
