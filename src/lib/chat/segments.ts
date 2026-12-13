import { parsePreferencePatch } from "./preference-patch";
import { CHAT_LIMITS, PROPOSAL_PREFIX, type ChatSegment, type PreferencePatch } from "./types";

export interface ParseOptions {
  /** Akış sürerken metnin sonundaki yarım işaret henüz gösterilmez. */
  streaming?: boolean;
}

/** Bundan uzun "yarım işaret" gerçek bir işaret değildir; metin sayılır. */
const MAX_PENDING_MARKER_CHARS = 200;

const PENDING_PLACE = /^\[\s*(#[^\]]*)?$/;
const PENDING_MARKDOWN = /(?:(?<!\*)\*|(?:^|\n)[ \t]*(?:#{1,6}|-|\d{1,2}[.)]))$/;
const PENDING_PROPOSAL = /^\[\[[^\]]*\]?$/;

/**
 * Sondaki yarım işaret başlangıcını (`[`, `[#1`, `[[tercih mes`) keser.
 * Akış bitince de aynı kesim yapılır: kapanmayan işaret kullanıcıya hiçbir zaman gösterilmez.
 */
function dropPendingTail(text: string): string {
  let start = text.lastIndexOf("[");
  if (start === -1) return text;
  if (start > 0 && text[start - 1] === "[") start -= 1;
  const tail = text.slice(start);
  if (tail.length > MAX_PENDING_MARKER_CHARS) return text;
  return PENDING_PLACE.test(tail) || PENDING_PROPOSAL.test(tail) ? text.slice(0, start) : text;
}

/** Küçük modellerin sık ürettiği Markdown'ı düz metne indirger; işaretlere dokunmaz. */
function stripMarkdown(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/^[ \t]*(?:#{1,6}[ \t]+|[-*•][ \t]+|\d{1,2}[.)][ \t]+)/gm, "")
    .replace(/\*\*|__/g, "")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n");
}

// Mekan işareti: `[#7]`, `[# 7]`, `[#7.]`, `[#7, #8]`. İkinci kol tüm `[[...]]`, üçüncü kol bozuk `[#...]` işaretidir.
const MARKER = /\[\s*(#\s*\d{1,3}(?:\s*[,;]\s*#?\s*\d{1,3})*)\s*[.,;:]?\s*\]|\[\[([^\]]*)\]\]|\[\s*#[^\]]*\]/g;
const PROPOSAL_BODY = new RegExp(`^\\s*${PROPOSAL_PREFIX}\\b\\s*:?([^]*)$`, "i");

type Piece =
  | { kind: "text"; text: string }
  | { kind: "place"; n: number }
  | { kind: "proposal"; patch: PreferencePatch };

/** Metni ve işaretleri sırayla ayırır; anlaşılmayan işaret metinden çıkar. */
function tokenize(text: string): Piece[] {
  const pieces: Piece[] = [];
  let last = 0;
  let proposalSeen = false;

  const pushText = (value: string) => {
    if (!value) return;
    const previous = pieces[pieces.length - 1];
    if (previous?.kind === "text") previous.text += value;
    else pieces.push({ kind: "text", text: value });
  };

  for (const match of text.matchAll(MARKER)) {
    pushText(text.slice(last, match.index));
    last = (match.index ?? 0) + match[0].length;

    if (match[1] !== undefined) {
      for (const digits of match[1].match(/\d+/g) ?? []) {
        const n = Number(digits);
        if (n >= 1 && n <= CHAT_LIMITS.maxPlaces) pieces.push({ kind: "place", n });
      }
    } else if (match[2] !== undefined && !proposalSeen) {
      const body = PROPOSAL_BODY.exec(match[2]);
      const patch = body ? parsePreferencePatch(body[1]) : null;
      if (patch) {
        proposalSeen = true;
        pieces.push({ kind: "proposal", patch });
      }
    }
    // Diğer her durum (tanınmayan, bozuk, ikinci teklif) sessizce atılır.
  }
  pushText(text.slice(last));
  return pieces;
}

function tidyText(text: string): string {
  return text
    .replace(/\[\[|\]\]/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([.,;:!?)])/g, "$1")
    .replace(/[ \t]+\n/g, "\n");
}

/**
 * Asistan metnini düz metin, mekan işareti ve tercih teklifi parçalarına ayırır.
 * Hoşgörülüdür: küçük sapmalar kabul edilir, anlaşılmayan işaret metinden çıkarılır.
 */
export function parseSegments(text: string, options: ParseOptions = {}): ChatSegment[] {
  let source = dropPendingTail(text);
  // Akışta satır sonundaki `*`, `#`, `-`, `1.` henüz Markdown işareti olup olmadığı belli olmayan başlangıçlardır; görünmesin.
  if (options.streaming) source = source.replace(PENDING_MARKDOWN, "");

  const pieces = tokenize(stripMarkdown(source));
  const segments: ChatSegment[] = [];

  pieces.forEach((piece, index) => {
    if (piece.kind === "place") {
      segments.push({ type: "place", n: piece.n });
    } else if (piece.kind === "proposal") {
      segments.push({ type: "proposal", patch: piece.patch });
    } else {
      let value = tidyText(piece.text);
      // Teklif düğmesi ayrı bir blok; çevresindeki boşluk ve satır sonları gereksiz.
      const before = pieces[index - 1];
      const after = pieces[index + 1];
      if (index === 0 || before?.kind === "proposal") value = value.trimStart();
      if (index === pieces.length - 1 || after?.kind === "proposal") value = value.trimEnd();
      if (value) segments.push({ type: "text", text: value });
    }
  });
  return segments;
}
