const OPEN_TAG = "<think>";
const CLOSE_TAG = "</think>";

export interface ThinkFilter {
  /** Yeni parçayı verir; dönen metin blok dışında kalan, artık güvenle iletilebilecek kısımdır. */
  push(chunk: string): string;
  /** Akış bittiğinde çağrılır: tamponda kalan düz metni verir, kapanmamış blok atılır. */
  flush(): string;
}

/** `text` sonunda, `tag`in başlangıcı olabilecek en uzun kısmın uzunluğu (tag'in tamamı hariç). */
function partialTagLength(text: string, tag: string): number {
  const max = Math.min(text.length, tag.length - 1);
  for (let length = max; length > 0; length--) {
    if (tag.startsWith(text.slice(text.length - length))) return length;
  }
  return 0;
}

/**
 * Akışta gelen metinden `<think>…</think>` bloklarını ayıklayan, durum tutan süzgeç.
 * Etiket parçalar arasında bölünebilir; bu yüzden yalnızca olası etiket başlangıcı kadar tampon tutulur.
 */
export function createThinkFilter(): ThinkFilter {
  let buffer = "";
  let insideThink = false;
  // Blok sonrasındaki baştaki boşluklar (genelde "\n\n") ilk görünür metinden kırpılır.
  let trimLeading = false;

  function emit(text: string): string {
    if (!trimLeading) return text;
    const trimmed = text.trimStart();
    if (trimmed) trimLeading = false;
    return trimmed;
  }

  function drain(): string {
    let out = "";
    for (;;) {
      if (insideThink) {
        const end = buffer.indexOf(CLOSE_TAG);
        if (end === -1) {
          // Düşünme metni atılır; yalnızca kapanış etiketinin olası başlangıcı saklanır.
          buffer = buffer.slice(buffer.length - partialTagLength(buffer, CLOSE_TAG));
          return out;
        }
        buffer = buffer.slice(end + CLOSE_TAG.length);
        insideThink = false;
        trimLeading = true;
      } else {
        const start = buffer.indexOf(OPEN_TAG);
        if (start === -1) {
          const keep = partialTagLength(buffer, OPEN_TAG);
          out += emit(buffer.slice(0, buffer.length - keep));
          buffer = buffer.slice(buffer.length - keep);
          return out;
        }
        out += emit(buffer.slice(0, start));
        buffer = buffer.slice(start + OPEN_TAG.length);
        insideThink = true;
      }
    }
  }

  return {
    push(chunk) {
      buffer += chunk;
      return drain();
    },
    flush() {
      // Kapanmamış blok ve yarım kapanış etiketi atılır; blok dışındaki yarım etiket ("<th") düz metindir.
      const rest = insideThink ? "" : emit(buffer);
      buffer = "";
      insideThink = false;
      return rest;
    },
  };
}
