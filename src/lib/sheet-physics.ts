/**
 * Alt panelin sürükleme fiziği; saf fonksiyonlar. Konum "görünen yükseklik" (px) olarak tutulur:
 * büyüdükçe panel yukarı çıkar, hız da yukarı doğru pozitiftir.
 */

/** Parmağın bir anlık konumu; `time` milisaniye (PointerEvent.timeStamp). */
export interface PointerSample {
  time: number;
  position: number;
}

/** Hız yalnızca son bu kadar milisaniyedeki örneklerden hesaplanır (eski hareket karışmasın). */
export const VELOCITY_WINDOW_MS = 100;

/** Parmak bırakmadan önce bu kadar süre kıpırdamadıysa bırakma hızı sıfır sayılır. */
export const STALE_SAMPLE_MS = 60;

/** Apple'ın kaydırma yavaşlama oranı (Designing Fluid Interfaces örnek kodu): normal his. */
export const DECELERATION_RATE = 0.998;

/**
 * Alt panel için oran: Apple'ın "normal" (0,998) ile "hızlı" (0,99) değeri arasında. 0,998'de orta
 * hızlı bir fırlatma (900 px/s ≈ 450 px yol) bile küçükten tama atlıyordu; 0,995'te aynı fırlatma
 * bir üst duruşa çıkar, ara duruşu ancak gerçekten güçlü bir fırlatma (≈ 3000 px/s) atlar.
 */
export const SHEET_DECELERATION_RATE = 0.995;

/**
 * Bırakma hızı (px/s): pencere içindeki en eski örnekle en yeni örnek arasındaki eğim.
 * Tek bir olaya değil kısa bir geçmişe bakılır; son iki olay arası titreşimi yumuşatır.
 */
export function releaseVelocity(
  samples: readonly PointerSample[],
  releaseTime: number,
  windowMs = VELOCITY_WINDOW_MS,
): number {
  if (samples.length < 2) return 0;
  const last = samples[samples.length - 1];
  if (releaseTime - last.time > STALE_SAMPLE_MS) return 0;
  const recent = samples.filter((s) => s.time >= last.time - windowMs);
  const first = recent[0];
  const elapsed = last.time - first.time;
  if (elapsed <= 0) return 0;
  return ((last.position - first.position) / elapsed) * 1000;
}

/**
 * Momentumun durduğu yere kadar alacağı yol (px). Fizik kitabındaki v²/2a değil; Apple'ın gönderdiği
 * üstel yavaşlama biçimi: (v / 1000) · d / (1 − d).
 */
export function projectDistance(velocity: number, decelerationRate = DECELERATION_RATE): number {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

/** Verilen değere en yakın duruşun sırası. */
export function nearestSnapIndex(value: number, snaps: readonly number[]): number {
  let best = 0;
  for (let i = 1; i < snaps.length; i++) {
    if (Math.abs(snaps[i] - value) < Math.abs(snaps[best] - value)) best = i;
  }
  return best;
}

/**
 * Bırakılan panelin gideceği duruş: bırakma noktasına değil, momentumla varacağı (izdüşüm) noktaya
 * en yakın duruş seçilir. Hızlı bir fırlatma bu yüzden uzaktaki duruşa da ulaşabilir.
 */
export function selectSnapIndex(
  position: number,
  velocity: number,
  snaps: readonly number[],
  decelerationRate = SHEET_DECELERATION_RATE,
): number {
  return nearestSnapIndex(position + projectDistance(velocity, decelerationRate), snaps);
}

/**
 * Lastik direnci: sınırın ötesine çekildikçe panel parmağı giderek daha az izler; sert bir duvar
 * yerine "burada başka bir şey yok" hissi. `dimension` direncin ölçeğidir (ekran yüksekliği).
 */
export function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  if (dimension <= 0) return 0;
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

/** Ham parmak konumunu [min, max] aralığına lastik direnciyle sığdırır; aralık içinde dokunmaz. */
export function applyRubberband(value: number, min: number, max: number, dimension: number): number {
  if (value > max) return max + rubberband(value - max, dimension);
  if (value < min) return min - rubberband(min - value, dimension);
  return value;
}
