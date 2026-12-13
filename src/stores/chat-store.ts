import { create } from "zustand";
import type { Locale } from "@/i18n/messages";
import { buildChatContext } from "@/lib/chat/context";
import {
  CHAT_LIMITS,
  isChatErrorCode,
  type ChatErrorCode,
  type ChatRequest,
  type ChatRole,
  type ChatStatusResponse,
  type ChatTurn,
} from "@/lib/chat/types";
import type { Preferences } from "@/lib/preferences";
import type { ScoredPlace } from "@/lib/scoring";
import type { UserData } from "@/lib/user-data";

const CHAT_ENDPOINT = "/api/chat";

export type ChatMessageStatus = "streaming" | "done" | "error" | "stopped";
export type ChatStatus = "idle" | "sending" | "streaming";
export type ChatAvailability = "unknown" | "enabled" | "disabled";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  /** Asistan mesajında, o mesaj gönderilirken üretilen `[#n]` → mekan kimliği eşlemesi; kullanıcı mesajında boş. */
  placeIds: Record<number, string>;
  status: ChatMessageStatus;
}

/** `send` çağıranın verdiği anlık görüntü; depo başka depoları kendisi okumaz (test edilebilirlik). */
export interface ChatSnapshot {
  ranked: readonly ScoredPlace[];
  preferences: Preferences;
  userData: UserData;
  locale: Locale;
}

interface ChatState {
  messages: ChatMessage[];
  status: ChatStatus;
  error: ChatErrorCode | null;
  availability: ChatAvailability;
  checkAvailability: () => Promise<void>;
  send: (text: string, snapshot: ChatSnapshot) => Promise<void>;
  /** Başarısız ya da yarım kalan son turu silip aynı soruyu yeniden gönderir. */
  retry: (snapshot: ChatSnapshot) => Promise<void>;
  stop: () => void;
  clear: () => void;
}

function isStatusResponse(body: unknown): body is ChatStatusResponse {
  return (
    typeof body === "object" &&
    body !== null &&
    typeof (body as { enabled?: unknown }).enabled === "boolean"
  );
}

async function readErrorCode(response: Response): Promise<ChatErrorCode> {
  try {
    const body = (await response.json()) as { error?: unknown } | null;
    if (isChatErrorCode(body?.error)) return body.error;
  } catch {
    // Gövde JSON değilse tanınmayan hata sayılır.
  }
  return "provider_error";
}

/**
 * Modele gidecek turlar: hatalı/boş asistan mesajları atılır; araya cevap girmemiş ardışık kullanıcı
 * mesajlarından yalnızca sonuncusu kalır (öncekiler cevapsız düşmüş denemelerdir). Son `maxTurns`
 * tur alınır ve ilk tur kullanıcıdan olur.
 */
export function buildTurns(history: readonly ChatMessage[], userText: string): ChatTurn[] {
  const turns: ChatTurn[] = [];
  const candidates: ChatTurn[] = history
    .filter((m) => m.role === "user" || (m.status !== "error" && m.content.trim() !== ""))
    .map((m) => ({ role: m.role, content: m.content }));
  candidates.push({ role: "user", content: userText });
  for (const turn of candidates) {
    if (turn.role === "user" && turns.at(-1)?.role === "user") turns.pop();
    turns.push(turn);
  }
  const recent = turns.slice(-CHAT_LIMITS.maxTurns);
  const firstUser = recent.findIndex((turn) => turn.role === "user");
  return recent.slice(firstUser);
}

// İstek kimliği, denetleyici ve kimlik sayacı arayüz durumu değil; depo dışında tutuluyor.
let activeController: AbortController | null = null;
let activeMessageId: string | null = null;
let requestCounter = 0;
let messageCounter = 0;
let availabilityRequest: Promise<void> | null = null;

export const useChatStore = create<ChatState>()((set, get) => {
  const patchMessage = (id: string, change: (message: ChatMessage) => ChatMessage) =>
    set((state) => ({ messages: state.messages.map((m) => (m.id === id ? change(m) : m)) }));

  const finish = (id: string, status: ChatMessageStatus, error: ChatErrorCode | null) => {
    patchMessage(id, (m) => ({ ...m, status }));
    set({ status: "idle", error });
  };

  return {
    messages: [],
    status: "idle",
    error: null,
    availability: "unknown",

    checkAvailability: () => {
      // Aynı anda gelen çağrılar tek isteği paylaşır.
      availabilityRequest ??= (async () => {
        try {
          const response = await fetch(CHAT_ENDPOINT);
          const body: unknown = response.ok ? await response.json() : null;
          // Ağ ya da sunucu sorunu "kapalı" demek değildir; tekrar denenebilsin diye `unknown` kalır.
          if (isStatusResponse(body)) set({ availability: body.enabled ? "enabled" : "disabled" });
        } catch {
          // Ağ hatası: durum değişmez.
        } finally {
          availabilityRequest = null;
        }
      })();
      return availabilityRequest;
    },

    send: async (text, snapshot) => {
      const content = text.trim().slice(0, CHAT_LIMITS.maxMessageChars).trim();
      if (!content || get().status !== "idle") return;

      const { context, placeIds } = buildChatContext(
        snapshot.ranked,
        snapshot.preferences,
        snapshot.userData,
        snapshot.locale,
      );
      const request: ChatRequest = { messages: buildTurns(get().messages, content), context };

      const controller = new AbortController();
      const requestId = ++requestCounter;
      const assistantId = `m${++messageCounter}`;
      activeController = controller;
      activeMessageId = assistantId;
      // stop() ve clear() isteği iptal eder; geç gelen parçalar yeni durumu ezmemeli.
      const isStale = () => requestId !== requestCounter || controller.signal.aborted;

      set((state) => ({
        messages: [
          ...state.messages,
          { id: `m${++messageCounter}`, role: "user", content, placeIds: {}, status: "done" },
          { id: assistantId, role: "assistant", content: "", placeIds, status: "streaming" },
        ],
        status: "sending",
        error: null,
      }));

      const fail = (code: ChatErrorCode) => finish(assistantId, "error", code);

      try {
        const response = await fetch(CHAT_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request),
          signal: controller.signal,
        });
        if (isStale()) return;
        if (!response.ok) {
          const code = await readErrorCode(response);
          if (isStale()) return;
          fail(code);
          return;
        }
        if (!response.body) {
          fail("provider_error");
          return;
        }

        const reader = response.body.getReader();
        // Gövde iptale kendiliğinden tepki vermeyebilir; okuyucuyu kapatmak bekleyen read()'i çözer.
        controller.signal.addEventListener("abort", () => void reader.cancel().catch(() => undefined), {
          once: true,
        });
        // `stream: true`: çok baytlı UTF-8 karakter iki parçaya bölünse de bozulmaz.
        const decoder = new TextDecoder();
        let received = "";
        const append = (chunk: string) => {
          if (!chunk) return;
          received += chunk;
          patchMessage(assistantId, (m) => ({ ...m, content: m.content + chunk }));
          set({ status: "streaming" });
        };

        for (;;) {
          const { done, value } = await reader.read();
          if (isStale()) return;
          if (done) break;
          append(decoder.decode(value, { stream: true }));
        }
        append(decoder.decode());

        if (received.trim() === "") fail("provider_error");
        else finish(assistantId, "done", null);
      } catch {
        if (isStale()) return;
        fail("network_error");
      } finally {
        if (activeController === controller) {
          activeController = null;
          activeMessageId = null;
        }
      }
    },

    retry: async (snapshot) => {
      if (get().status !== "idle") return;
      const { messages } = get();
      const last = messages.at(-1);
      // Yeniden denenecek tur: hatalı/durdurulmuş asistan cevabı ve onun sorusu, ya da cevabı hiç oluşmamış son soru.
      const failedReply = last?.role === "assistant" && last.status !== "done" && last.status !== "streaming";
      const questionIndex = messages.length - (failedReply ? 2 : 1);
      const question = messages[questionIndex];
      if (!(failedReply || last?.role === "user") || question?.role !== "user") return;
      set({ messages: messages.slice(0, questionIndex), error: null });
      await get().send(question.content, snapshot);
    },

    stop: () => {
      if (!activeController) return;
      const id = activeMessageId;
      activeController.abort();
      activeController = null;
      activeMessageId = null;
      // İptal hata değildir: o ana kadar gelen metin korunur.
      if (id) patchMessage(id, (m) => ({ ...m, status: "stopped" }));
      set({ status: "idle" });
    },

    clear: () => {
      activeController?.abort();
      activeController = null;
      activeMessageId = null;
      requestCounter += 1;
      set({ messages: [], status: "idle", error: null });
    },
  };
});
