import { useLayoutEffect, useState, type RefObject } from "react";

export interface ElementBox {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const EMPTY: ElementBox = { top: 0, right: 0, bottom: 0, left: 0 };

/**
 * Öğenin konumlandığı kapsayıcıya göre yerleşim kutusu; boyut ya da pencere değişince yenilenir.
 * Harita payını panelin gerçek ölçüsünden hesaplamak için (rem tabanlı genişlik yazı boyutuyla
 * değişebilir). `offset*` dönüşümlerden etkilenmez: belirme animasyonundaki ölçek payı bozmaz.
 */
export function useElementBox(ref: RefObject<HTMLElement | null>, remeasureKey?: unknown): ElementBox {
  const [box, setBox] = useState<ElementBox>(EMPTY);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = {
        top: el.offsetTop,
        left: el.offsetLeft,
        right: el.offsetLeft + el.offsetWidth,
        bottom: el.offsetTop + el.offsetHeight,
      };
      setBox((prev) =>
        prev.top === r.top && prev.right === r.right && prev.bottom === r.bottom && prev.left === r.left
          ? prev
          : { top: r.top, right: r.right, bottom: r.bottom, left: r.left },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
    // Anahtar değişince (ör. masaüstü/dar ekran geçişi) ref başka bir öğeyi gösterir; yeniden bağlanır.
  }, [ref, remeasureKey]);

  return box;
}
