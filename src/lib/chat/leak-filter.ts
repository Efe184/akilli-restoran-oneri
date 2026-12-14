import type { Locale } from "@/i18n/messages";

/** Yanıtta bu uzunlukta (normalize edilmiş) bir istem alıntısı varsa sızıntı sayılır. */
export const LEAK_MIN_QUOTE_CHARS = 40;

export const LEAK_REFUSAL: Record<Locale, string> = {
  tr: "Bunu paylaşamam; yakındaki yemek mekanları hakkında yardımcı olabilirim.",
  en: "I can't share that; I can help with nearby food places.",
};

export interface LeakFilter {
  /** Serbest bırakılabilecek metni verir; sızıntı bulunursa bekleyen metni atar ve ret cümlesini verir. */
  push(chunk: string): string;
  /** Akış bitince tamponu (sızıntı yoksa) bırakır. */
  flush(): string;
  /** Sızıntı bulunduysa true; çağıran sağlayıcı akışını kesmelidir. */
  readonly blocked: boolean;
}

/** Büyük/küçük harf ve boşluk farklarını yok sayar. */
export function normalizeForLeak(text: string): string {
  return text.toLowerCase().replace(/\s+/gu, " ");
}

// Aynı istem için kanaryalar bir kez türetilir: istem metni değişirse koruma kendiliğinden güncellenir.
const canaryCache = new Map<string, Set<string>>();

function canariesOf(secret: string): Set<string> {
  const cached = canaryCache.get(secret);
  if (cached) return cached;
  const normalized = normalizeForLeak(secret).trim();
  const set = new Set<string>();
  for (let i = 0; i + LEAK_MIN_QUOTE_CHARS <= normalized.length; i++) {
    set.add(normalized.slice(i, i + LEAK_MIN_QUOTE_CHARS));
  }
  canaryCache.set(secret, set);
  return set;
}

function containsCanary(text: string, canaries: Set<string>): boolean {
  const normalized = normalizeForLeak(text);
  for (let i = 0; i + LEAK_MIN_QUOTE_CHARS <= normalized.length; i++) {
    if (canaries.has(normalized.slice(i, i + LEAK_MIN_QUOTE_CHARS))) return true;
  }
  return false;
}

/**
 * Metindeki başlangıç noktasından geriye doğru, normalize edilmiş `count` karaktere denk gelen
 * en küçük indeks. Tamponun serbest bırakılmayan kuyruğunun uzunluğunu belirler.
 */
function tailStart(text: string, count: number): number {
  let seen = 0;
  let index = text.length;
  while (index > 0 && seen < count) {
    index--;
    // Boşluk öbeği tek karakter sayılır (normalizasyonla aynı).
    if (!(/\s/u.test(text[index]) && index + 1 < text.length && /\s/u.test(text[index + 1]))) seen++;
  }
  return index;
}

/**
 * Akan cevapta sistem isteminden kelimesi kelimesine alıntı arar (en az `LEAK_MIN_QUOTE_CHARS` karakter).
 * Yalnızca son birkaç on karakter tamponda tutulur; bu kuyruk, henüz tamamlanmamış bir alıntının
 * parçalarının kullanıcıya erken ulaşmasını engeller. Model istemi çevirir ya da yeniden ifade ederse
 * yakalanmaz: bu, istem kuralının tamamlayıcısıdır, yerine geçmez.
 */
export function createLeakFilter(secret: string, refusal: string): LeakFilter {
  const canaries = canariesOf(secret);
  let pending = "";
  let blocked = false;

  function block(): string {
    blocked = true;
    pending = "";
    return refusal;
  }

  return {
    get blocked() {
      return blocked;
    },
    push(chunk) {
      if (blocked) return "";
      pending += chunk;
      if (containsCanary(pending, canaries)) return block();
      // Kuyruk en az bir alıntı uzunluğu kadar kalır; öncesi güvenle bırakılır.
      const cut = tailStart(pending, LEAK_MIN_QUOTE_CHARS);
      const released = pending.slice(0, cut);
      pending = pending.slice(cut);
      return released;
    },
    flush() {
      if (blocked) return "";
      if (containsCanary(pending, canaries)) return block();
      const rest = pending;
      pending = "";
      return rest;
    },
  };
}
