/**
 * Apple yayları iki tasarımcı dostu parametreyle tanımlar: tepki süresi (saniye, sönümsüz yayın bir
 * salınım periyodu) ve sönüm oranı (1 = sıçramasız, 1'in altı = sıçramalı). Motion kütle-yay
 * sabitleri istediği için bu çeviri yapılır (kütle 1):
 *   sertlik = (2π / tepki)²,  sönüm = 4π · oran / tepki
 */
export interface SpringConstants {
  stiffness: number;
  damping: number;
  mass: number;
}

export function springFromResponse(response: number, dampingRatio: number): SpringConstants {
  const stiffness = ((2 * Math.PI) / response) ** 2;
  const damping = (4 * Math.PI * dampingRatio) / response;
  return { stiffness, damping, mass: 1 };
}

/** Varsayılan: kritik sönümlü, sakin yerleşen yay (Apple'ın "taşı/yeniden konumla" değeri ~0,4 s). */
export const SPRING_CALM = springFromResponse(0.35, 1);

/** Yalnızca momentum taşıyan jestten sonra: hafif sıçrama (Apple'ın çekmece değeri: oran 0,8, tepki 0,3 s). */
export const SPRING_MOMENTUM = springFromResponse(0.3, 0.8);
