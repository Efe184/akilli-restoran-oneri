import OpenAI, { APIError } from "openai";
import { CHAT_LIMITS } from "./types";

export interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  /** Sağlayıcıya özgü ek gövde alanları (ör. düşünmeyi kapatan parametre). */
  extraBody: Record<string, unknown>;
}

export interface ProviderMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface StreamOptions {
  /** İstemci bağlantıyı keserse sağlayıcı isteği de iptal edilir. */
  signal?: AbortSignal;
  /** Testlerde sahte `fetch` enjekte etmek için. */
  fetch?: typeof fetch;
  /** Tüm akış için üst süre. */
  timeoutMs?: number;
}

export const LLM_TEMPERATURE = 0.3;
export const LLM_TIMEOUT_MS = 60_000;

/** `provider_busy`: sağlayıcının 429 yanıtı (ücretsiz katman sınırı); `provider_error`: diğer her hata. */
export class ProviderError extends Error {
  constructor(readonly code: "provider_busy" | "provider_error") {
    super(code);
    this.name = "ProviderError";
  }
}

function parseExtraBody(raw: string | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/** Üç değişkenin üçü de doluysa yapılandırmayı verir; biri eksikse özellik kapalıdır (null). */
export function readLlmConfig(env: Record<string, string | undefined>): LlmConfig | null {
  const baseUrl = env.LLM_BASE_URL?.trim();
  const apiKey = env.LLM_API_KEY?.trim();
  const model = env.LLM_MODEL?.trim();
  if (!baseUrl || !apiKey || !model || !URL.canParse(baseUrl)) return null;
  return { baseUrl, apiKey, model, extraBody: parseExtraBody(env.LLM_EXTRA_BODY) };
}

function toProviderError(error: unknown): ProviderError {
  if (error instanceof ProviderError) return error;
  return new ProviderError(
    error instanceof APIError && error.status === 429 ? "provider_busy" : "provider_error",
  );
}

/**
 * Akışlı sohbet tamamlama isteği atar ve yalnızca `content` metin parçalarını sırayla verir
 * (`reasoning` alanlarındaki düşünme metni iletilmez). Hatalar `ProviderError` olarak fırlar;
 * çağıran `signal`i iptal ettiyse akış sessizce biter.
 */
export async function* streamChatCompletion(
  config: LlmConfig,
  messages: ProviderMessage[],
  options: StreamOptions = {},
): AsyncGenerator<string, void, void> {
  // Ücretsiz katmanda otomatik yeniden denemeler sınırı daha çabuk tüketir; bu yüzden kapalı.
  const client = new OpenAI({
    baseURL: config.baseUrl,
    apiKey: config.apiKey,
    maxRetries: 0,
    fetch: options.fetch,
  });
  const timeout = AbortSignal.timeout(options.timeoutMs ?? LLM_TIMEOUT_MS);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

  try {
    // Ek alanlar önce yayılır: model, mesajlar ve akış ayarı yapılandırmadan ezilemez.
    const stream = await client.chat.completions.create(
      {
        ...config.extraBody,
        model: config.model,
        messages,
        stream: true,
        temperature: LLM_TEMPERATURE,
        max_tokens: CHAT_LIMITS.maxOutputTokens,
      },
      { signal },
    );
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) yield text;
    }
  } catch (error) {
    // İstemci vazgeçtiyse hata değil, normal bitiştir; zaman aşımı ise sağlayıcı hatasıdır.
    if (options.signal?.aborted) return;
    throw toProviderError(error);
  }
}
