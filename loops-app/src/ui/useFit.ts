import { useEffect, useState, type RefObject } from 'react';

/** Calcula el tamaño máximo con una proporción dada dentro de un contenedor. */
export function useFit(ref: RefObject<HTMLElement | null>, ratio: number, pad = 0) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const calc = () => {
      const W = el.clientWidth - pad * 2;
      const H = el.clientHeight - pad * 2;
      let w = W;
      let h = w / ratio;
      if (h > H) {
        h = H;
        w = h * ratio;
      }
      setSize({ w: Math.max(0, Math.floor(w)), h: Math.max(0, Math.floor(h)) });
    };
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    calc();
    return () => ro.disconnect();
  }, [ref, ratio, pad]);
  return size;
}
