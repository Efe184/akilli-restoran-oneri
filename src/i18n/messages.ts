export const messages = {
  tr: {
    appName: "Akıllı Restoran Öneri",
    mapLoading: "Harita yükleniyor…",
    locating: "Konumun belirleniyor…",
    locationGps: "Konumun bulundu",
    locationManual: "Konum haritadan seçildi",
    accuracy: "Doğruluk: yaklaşık {meters} m",
    denied: "Konum izni verilmedi. Tarayıcı ayarlarından izin verebilir ya da konumu haritadan seçebilirsin.",
    unavailable: "Konum alınamadı. Tekrar deneyebilir ya da konumu haritadan seçebilirsin.",
    timeout: "Konum isteği zaman aşımına uğradı. Tekrar deneyebilir ya da konumu haritadan seçebilirsin.",
    unsupported: "Tarayıcın konum özelliğini desteklemiyor. Konumu haritadan seçebilirsin.",
    useMyLocation: "Konumumu kullan",
    retry: "Tekrar dene",
    pickOnMap: "Haritadan seç",
    pickingHint: "Konumunu belirlemek için haritada bir noktaya tıkla.",
    cancel: "Vazgeç",
    recenter: "Konumuma git",
    youAreHere: "Buradasın",
  },
  en: {
    appName: "Smart Restaurant Finder",
    mapLoading: "Loading map…",
    locating: "Finding your location…",
    locationGps: "Location found",
    locationManual: "Location picked on the map",
    accuracy: "Accuracy: about {meters} m",
    denied: "Location permission was not granted. You can allow it in your browser settings or pick a location on the map.",
    unavailable: "Could not get your location. You can try again or pick a location on the map.",
    timeout: "The location request timed out. You can try again or pick a location on the map.",
    unsupported: "Your browser does not support geolocation. You can pick a location on the map.",
    useMyLocation: "Use my location",
    retry: "Try again",
    pickOnMap: "Pick on map",
    pickingHint: "Click a point on the map to set your location.",
    cancel: "Cancel",
    recenter: "Go to my location",
    youAreHere: "You are here",
  },
} as const;

export type Locale = keyof typeof messages;
export type MessageKey = keyof (typeof messages)["tr"];

export const DEFAULT_LOCALE: Locale = "tr";

export function translate(
  locale: Locale,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const template: string = messages[locale][key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
