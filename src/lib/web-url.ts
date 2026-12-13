export interface SafeWebUrl {
  href: string;
  /** Kullanıcıya gösterilen kısa ad: "www." olmadan sunucu adı. */
  host: string;
}

const HAS_SCHEME = /^[a-z][a-z\d+.-]*:/i;

/**
 * OSM `website` etiketini güvenle bağlanabilir adrese çevirir. Yalnızca http ve https kabul edilir;
 * `javascript:` gibi şemalar ve ayrıştırılamayan değerler `null` döner.
 * OSM'de şemasız ("www.ornek.com") değerler sık olduğu için şema yoksa https varsayılır.
 */
export function toSafeWebUrl(raw: string | null | undefined): SafeWebUrl | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  const candidate = HAS_SCHEME.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (!url.hostname) return null;
  return { href: url.href, host: url.hostname.replace(/^www\./i, "") };
}
