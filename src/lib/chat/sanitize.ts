export interface SanitizeOptions {
  /**
   * Modelin kendi yazdığı geçmiş cevaplarda `[#n]` ve `[[tercih ...]]` işaretleri korunur;
   * aksi halde model sonraki turlarda işaret biçimini bozuk görür ve taklit eder.
   */
  keepMarkers?: boolean;
}

// \p{Cc}: denetim karakterleri, \p{Cf}: görünmez biçim karakterleri (sıfır genişlikli, yön kontrolü),
// \s: satır sonu ve çeşitli boşluklar (U+2028/2029 dahil).
const CONTROL_OR_INVISIBLE = /[\p{Cc}\p{Cf}]/gu;
const WHITESPACE_RUN = /\s+/gu;
// `[[` ve `[#` içindeki her `[`, `]]` içindeki her `]` değişir (önden ve geriye bakış özgün metne göre
// çalışır; bu yüzden `[[[` gibi ardışık dizilerde de tek geçişte hiçbir çift kalmaz).
const MARKER_OPEN = /\[(?=[[#])|(?<=\[)\[/g;
const MARKER_CLOSE = /\](?=\])|(?<=\])\]/g;

/**
 * Modele gidecek serbest metni (mekan adı, kullanıcı mesajı) tek satıra indirger,
 * etiket ve işaret benzeri dizileri etkisizleştirir ve `maxChars` karakterle (kod noktası) sınırlar.
 * Etkisizleştirme uzunluğu değiştirmez: `<` `>` benzer görünümlü `‹` `›` olur, işaret ayraçları parantez olur.
 */
export function sanitizeText(
  input: string,
  maxChars: number,
  options: SanitizeOptions = {},
): string {
  let text = input.replace(CONTROL_OR_INVISIBLE, " ").replace(WHITESPACE_RUN, " ").trim();
  text = text.replace(/</g, "\u2039").replace(/>/g, "\u203a");
  if (!options.keepMarkers) {
    text = text.replace(MARKER_OPEN, "(").replace(MARKER_CLOSE, ")");
  }
  const chars = Array.from(text);
  return chars.length > maxChars ? chars.slice(0, maxChars).join("").trimEnd() : text;
}
