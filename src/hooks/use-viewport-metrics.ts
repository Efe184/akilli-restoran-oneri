import { useEffect, useState } from "react";

export interface ViewportMetrics {
  /** Pencerenin iç yüksekliği (px). */
  height: number;
  /** Kök yazı boyutu (px); rem cinsinden ölçüleri piksele çevirmek için. */
  rem: number;
}

function read(): ViewportMetrics {
  if (typeof window === "undefined") return { height: 0, rem: 16 };
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return { height: window.innerHeight, rem };
}

/** Pencere yüksekliği ve kök yazı boyutu; pencere boyutu değişince güncellenir. */
export function useViewportMetrics(): ViewportMetrics {
  const [metrics, setMetrics] = useState(read);
  useEffect(() => {
    const update = () =>
      setMetrics((prev) => {
        const next = read();
        return prev.height === next.height && prev.rem === next.rem ? prev : next;
      });
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return metrics;
}
