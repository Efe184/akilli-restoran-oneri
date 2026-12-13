import type { MessageKey } from "@/i18n/messages";
import type { ChatErrorCode, ChatRole, ChatSegment } from "@/lib/chat/types";
import type { ScoredPlace } from "@/lib/scoring";

/**
 * Asistan arayüzünün saf yardımcıları: işaret çözme, hata sunumu, kaydırma ve sayaç kararları.
 * Bileşenler bunları kullanır; mantık burada test edilir.
 */

/** Sıralı listeyi kimliğe göre arama tablosuna çevirir (her mesajda yeniden aramamak için). */
export function indexRanked(ranked: readonly ScoredPlace[]): Map<string, ScoredPlace> {
  return new Map(ranked.map((scored) => [scored.place.id, scored]));
}

/**
 * `[#n]` işaretini o mesajın eşlemesiyle gerçek mekana çözer. Eşlemede yoksa ya da mekan artık o anki
 * listede değilse (konum ya da tercih değişti) `null`: arayüz işareti hiç çizmez.
 */
export function resolvePlace(
  n: number,
  placeIds: Readonly<Record<number, string>>,
  byId: ReadonlyMap<string, ScoredPlace>,
): ScoredPlace | null {
  const id = placeIds[n];
  return id === undefined ? null : (byId.get(id) ?? null);
}

/** Mesajda anılan ve çözülebilen mekanlar; ilk anılış sırasıyla, her biri bir kez. */
export function mentionedPlaces(
  segments: readonly ChatSegment[],
  placeIds: Readonly<Record<number, string>>,
  byId: ReadonlyMap<string, ScoredPlace>,
): ScoredPlace[] {
  const seen = new Set<string>();
  const result: ScoredPlace[] = [];
  for (const segment of segments) {
    if (segment.type !== "place") continue;
    const scored = resolvePlace(segment.n, placeIds, byId);
    if (!scored || seen.has(scored.place.id)) continue;
    seen.add(scored.place.id);
    result.push(scored);
  }
  return result;
}

export interface ErrorView {
  messageKey: MessageKey;
  /** "Tekrar dene" anlamlı mı (aynı mesaj yeniden gönderilince düzelebilir mi)? */
  retry: boolean;
}

/** Hata kodlarının kullanıcıya sunumu. Geçersiz istek aynı metinle tekrar denenince düzelmez. */
export const ERROR_VIEW: Record<ChatErrorCode, ErrorView> = {
  not_configured: { messageKey: "chatDisabledTitle", retry: false },
  invalid_request: { messageKey: "chatErrorInvalid", retry: false },
  rate_limited: { messageKey: "chatErrorRateLimited", retry: true },
  provider_busy: { messageKey: "chatErrorBusy", retry: true },
  provider_error: { messageKey: "chatErrorProvider", retry: true },
  network_error: { messageKey: "chatErrorNetwork", retry: true },
};

/** "Tekrar dene" için son kullanıcı mesajı; yoksa `null`. */
export function lastUserText(messages: readonly { role: ChatRole; content: string }[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user") return messages[i].content;
  }
  return null;
}

/** Bu kadar pikselden yakınsa kullanıcı "en altta" sayılır; yeni içerik onu aşağıda tutar. */
export const STICK_THRESHOLD_PX = 48;

export function isNearBottom(
  metrics: { scrollTop: number; clientHeight: number; scrollHeight: number },
  threshold = STICK_THRESHOLD_PX,
): boolean {
  return metrics.scrollHeight - metrics.scrollTop - metrics.clientHeight <= threshold;
}

/** Karakter sayacı sınırın bu oranına yaklaşınca görünür; daha önce dikkat dağıtmaz. */
export const COUNTER_RATIO = 0.8;

export function shouldShowCounter(length: number, max: number, ratio = COUNTER_RATIO): boolean {
  return length >= Math.floor(max * ratio);
}

interface MessageLike {
  role: ChatRole;
  content: string;
  status: string;
}

/**
 * "Tekrar dene" aynı metni yeni bir mesaj olarak gönderir. Yanıtı hiç gelmeden düşen bir kullanıcı
 * mesajı, hemen ardından aynı metinle yeniden gönderildiyse görünümde tekrar çizilmez.
 */
export function collapseRetries<T extends MessageLike>(messages: readonly T[]): T[] {
  return messages.filter((message, i) => {
    if (message.role !== "user") return true;
    const reply = messages[i + 1];
    const next = messages[i + 2];
    const failedWithoutText = reply?.role === "assistant" && reply.status === "error" && reply.content.trim() === "";
    return !(failedWithoutText && next?.role === "user" && next.content === message.content);
  });
}
