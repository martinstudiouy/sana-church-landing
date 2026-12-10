import { useEffect, useRef } from 'react';
import { LoopRenderer } from '../engine/renderer';
import type { LoopParams } from '../engine/types';
import { useApp } from '../store';
import { loadLogo, logoColor } from '../data/brand';

/** Canvas que reproduce un loop en tiempo real. */
export function LiveLoop(props: { params: LoopParams; maxLong?: number; className?: string; onPhase?: (p: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paramsRef = useRef(props.params);
  paramsRef.current = props.params;
  const onPhaseRef = useRef(props.onPhase);
  onPhaseRef.current = props.onPhase;
  const rendererRef = useRef<LoopRenderer | null>(null);
  const brand = useApp((s) => s.brand);
  const colorRef = useRef(logoColor(brand));
  colorRef.current = logoColor(brand);
  const maxLong = props.maxLong ?? 1920;

  useEffect(() => {
    const canvas = canvasRef.current!;
    let renderer: LoopRenderer;
    try {
      renderer = new LoopRenderer(canvas);
    } catch (e) {
      console.error(e);
      return;
    }
    rendererRef.current = renderer;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let w = canvas.clientWidth * dpr;
      let h = canvas.clientHeight * dpr;
      const long = Math.max(w, h);
      if (long > maxLong) {
        w = (w * maxLong) / long;
        h = (h * maxLong) / long;
      }
      renderer.setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)));
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = paramsRef.current;
      const t = (now - t0) / 1000;
      const phase = (t / p.duration) % 1;
      try {
        renderer.render(p, { phase, frame: Math.floor(t * 30), logoColor: colorRef.current });
      } catch (e) {
        console.error(e);
        return;
      }
      onPhaseRef.current?.(phase);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [maxLong]);

  useEffect(() => {
    let alive = true;
    loadLogo(brand)
      .then((l) => alive && rendererRef.current?.setLogo(l.image, l.aspect))
      .catch(() => rendererRef.current?.setLogo(null));
    return () => {
      alive = false;
    };
  }, [brand]);

  return <canvas ref={canvasRef} className={props.className ?? 'live'} />;
}
