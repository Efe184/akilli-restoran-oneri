import { create } from "zustand";
import type { Coordinates } from "@/lib/geo";

export type LocationStatus =
  | "idle"
  | "locating"
  | "ready"
  | "denied"
  | "unavailable"
  | "timeout"
  | "unsupported";

export type LocationSource = "gps" | "manual";

interface LocationState {
  position: Coordinates | null;
  /** Tarayıcının bildirdiği doğruluk yarıçapı (metre). Elle seçilen konumda yoktur. */
  accuracy: number | null;
  source: LocationSource | null;
  status: LocationStatus;
  /** Açıkken haritaya yapılan ilk tıklama konumu elle belirler. */
  picking: boolean;
  startWatching: () => void;
  stopWatching: () => void;
  setManualPosition: (position: Coordinates) => void;
  setPicking: (picking: boolean) => void;
}

const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 10_000,
  timeout: 15_000,
};

const ERROR_STATUS: Record<number, LocationStatus> = {
  1: "denied",
  2: "unavailable",
  3: "timeout",
};

// watchPosition kimliği arayüz durumu değil; depo dışında tutuluyor.
let watchId: number | null = null;

function clearWatch() {
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }
}

export const useLocationStore = create<LocationState>()((set, get) => ({
  position: null,
  accuracy: null,
  source: null,
  status: "idle",
  picking: false,

  startWatching: () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      set({ status: "unsupported" });
      return;
    }
    clearWatch();
    // Elde bir konum varsa (ör. elle seçilmiş) yenisi gelene kadar onu göstermeye devam et.
    set({ status: get().position ? "ready" : "locating", picking: false });

    watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        set({
          position: { lat: coords.latitude, lon: coords.longitude },
          accuracy: coords.accuracy,
          source: "gps",
          status: "ready",
        });
      },
      (error) => {
        // Elle seçilmiş ya da daha önce alınmış bir konum varsa onu geçersiz kılma.
        if (get().position) return;
        set({ status: ERROR_STATUS[error.code] ?? "unavailable" });
      },
      GEOLOCATION_OPTIONS,
    );
  },

  stopWatching: clearWatch,

  setManualPosition: (position) => {
    // Kullanıcı konumu elle seçtiyse GPS güncellemeleri bunu ezmemeli.
    clearWatch();
    set({ position, accuracy: null, source: "manual", status: "ready", picking: false });
  },

  setPicking: (picking) => set({ picking }),
}));
