import { animate, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { applyRubberband, releaseVelocity, selectSnapIndex, type PointerSample } from "@/lib/sheet-physics";
import { cycleSnap, SNAP_IDS, snapList, stepSnap, type SnapHeights, type SnapId } from "@/lib/sheet-snaps";
import { SPRING_CALM, SPRING_MOMENTUM } from "@/lib/springs";

/** Bu kadar dikey hareketten sonra dokunuş sürükleme sayılır (öncesi sekmeye dokunmadır). */
const DRAG_THRESHOLD_PX = 8;
/** Bırakma hızı bunun üstündeyse jest momentum taşır: hafif sıçramalı yay kullanılır. */
const FLING_VELOCITY = 400;
/** Hız için tutulan en fazla örnek sayısı (yalnızca son ~100 ms kullanılır). */
const MAX_SAMPLES = 16;
/** Sürükleme bittikten sonra bu süre içinde gelen tıklama sürüklemenin parçası sayılır ve yutulur. */
const CLICK_SUPPRESS_MS = 300;

interface Gesture {
  pointerId: number;
  /** Sürükleme başlayınca işaretçiyi yakalayacak öğe (başlık). */
  element: HTMLElement;
  /** Parmağın tuttuğu nokta ile panelin o anki yüksekliği: tutulan yer korunur, panel zıplamaz. */
  startY: number;
  startHeight: number;
  dragging: boolean;
  samples: PointerSample[];
}

interface SheetDragOptions {
  /** Panelin görünen yüksekliği; ekrandaki (sunum) değer budur. */
  height: MotionValue<number>;
  heights: SnapHeights;
  snap: SnapId;
  onSnapChange: (snap: SnapId) => void;
  reducedMotion: boolean;
  /** Lastik direncinin ölçeği. */
  viewportHeight: number;
}

/**
 * Alt panelin sürüklenmesi. Parmak 1:1 izlenir; bırakınca hız geçmişinden hız, izdüşümden duruş
 * seçilir ve oraya bırakma hızını devralan bir yayla gidilir. Hareket sürerken yeniden tutulursa
 * animasyon o anki konumda durur ve parmak oradan devam eder.
 */
export function useSheetDrag(options: SheetDragOptions) {
  const optionsRef = useRef(options);
  useLayoutEffect(() => {
    optionsRef.current = options;
  });

  const animation = useRef<AnimationPlaybackControls | null>(null);
  const gesture = useRef<Gesture | null>(null);
  // Son sürüklemenin bittiği an (performance.now); hemen ardından gelen tıklama yok sayılır.
  const dragEndedAt = useRef(Number.NEGATIVE_INFINITY);
  // En son hangi duruşa gidildiği: dışarıdan gelen duruş değişikliğini (seçim, klavye) ayırt etmek için.
  const settledSnap = useRef<SnapId | null>(null);

  const settle = useCallback((target: SnapId, velocity: number) => {
    const { height, heights, reducedMotion } = optionsRef.current;
    settledSnap.current = target;
    animation.current?.stop();
    const to = heights[target];
    // Hareket azaltılmışsa yay yerine anında konumlanır.
    if (reducedMotion) {
      height.set(to);
      return;
    }
    const spring = Math.abs(velocity) > FLING_VELOCITY ? SPRING_MOMENTUM : SPRING_CALM;
    animation.current = animate(height, to, { type: "spring", ...spring, velocity });
  }, []);

  // Duruş dışarıdan değişti (mekan seçimi, tutamak düğmesi) ya da ilk açılış: oraya git.
  const { snap } = options;
  useEffect(() => {
    if (gesture.current?.dragging) return;
    if (settledSnap.current !== snap) settle(snap, 0);
  }, [snap, settle]);

  // Pencere boyutu değişince duruşların yüksekliği de değişir; panel yeni yerine anında oturur.
  const { peek, half, full } = options.heights;
  useEffect(() => {
    const current = settledSnap.current;
    if (current === null || gesture.current?.dragging) return;
    animation.current?.stop();
    optionsRef.current.height.set(optionsRef.current.heights[current]);
  }, [peek, half, full]);

  useEffect(() => () => animation.current?.stop(), []);

  // Hareket ve bırakma pencereden dinlenir: fare eşik aşılmadan başlığın dışına çıksa da kaçmaz.
  // Basışta yakalama yapılmaz, yoksa sekmeye dokunma tıklamaya dönüşmezdi.
  const detachWindow = useRef<(() => void) | null>(null);
  useEffect(() => () => detachWindow.current?.(), []);

  const move = (event: globalThis.PointerEvent) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    const { height, heights, viewportHeight } = optionsRef.current;
    if (!g.dragging) {
      const moved = g.startY - event.clientY;
      if (Math.abs(moved) < DRAG_THRESHOLD_PX) return;
      // Eşik aşıldı: işaretçi yakalanır. Başlangıç eşik kadar kaydırılır; panel sıçramadan,
      // eşiği aşan hareketle birlikte gelmeye başlar.
      g.dragging = true;
      g.startY -= Math.sign(moved) * DRAG_THRESHOLD_PX;
      g.startHeight = height.get();
      try {
        g.element.setPointerCapture(event.pointerId);
      } catch {
        // İşaretçi bu arada bırakılmışsa yakalama hata verir; olaylar pencereden izlenmeye devam eder.
      }
    }
    const raw = g.startHeight + (g.startY - event.clientY);
    height.set(applyRubberband(raw, heights.peek, heights.full, viewportHeight));
    g.samples.push({ time: event.timeStamp, position: raw });
    if (g.samples.length > MAX_SAMPLES) g.samples.shift();
  };

  const finish = (event: globalThis.PointerEvent) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    gesture.current = null;
    detachWindow.current?.();
    const { height, heights, snap: currentSnap, onSnapChange } = optionsRef.current;
    if (!g.dragging) {
      // Dokunma sürüklemeye dönüşmedi; tutulurken durdurulan hareket kaldığı yerden tamamlanır.
      settle(settledSnap.current ?? currentSnap, 0);
      return;
    }
    dragEndedAt.current = performance.now();
    const cancelled = event.type === "pointercancel";
    const velocity = cancelled ? 0 : releaseVelocity(g.samples, event.timeStamp);
    const target = SNAP_IDS[selectSnapIndex(height.get(), velocity, snapList(heights))];
    settle(target, velocity);
    if (target !== currentSnap) onSnapChange(target);
  };

  const headerProps = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      // Hareket halindeki panel tutulduğu anda durur: sonraki her şey ekrandaki değerden başlar.
      animation.current?.stop();
      const value = optionsRef.current.height.get();
      gesture.current = {
        pointerId: event.pointerId,
        element: event.currentTarget,
        startY: event.clientY,
        startHeight: value,
        dragging: false,
        samples: [{ time: event.timeStamp, position: value }],
      };
      detachWindow.current?.();
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", finish);
      window.addEventListener("pointercancel", finish);
      detachWindow.current = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("pointercancel", finish);
        detachWindow.current = null;
      };
    },
    // Sürüklemenin sonunda gelen tıklama bir sekmeyi ya da tutamağı tetiklemesin.
    onClickCapture: (event: MouseEvent<HTMLElement>) => {
      if (performance.now() - dragEndedAt.current > CLICK_SUPPRESS_MS) return;
      dragEndedAt.current = Number.NEGATIVE_INFINITY;
      event.preventDefault();
      event.stopPropagation();
    },
  };

  const handleProps = {
    onClick: () => {
      const { snap: current, onSnapChange } = optionsRef.current;
      onSnapChange(cycleSnap(current));
    },
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      const direction = event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0;
      if (direction === 0) return;
      event.preventDefault();
      const { snap: current, onSnapChange } = optionsRef.current;
      const next = stepSnap(current, direction);
      if (next !== current) onSnapChange(next);
    },
  };

  return { headerProps, handleProps };
}
