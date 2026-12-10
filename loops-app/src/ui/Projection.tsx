import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../store';
import { LiveLoop } from './LiveLoop';
import { useFit } from './useFit';

/** Pantalla completa para proyectar sin exportar. Esc sale, flechas pasan entre favoritos. */
export function Projection() {
  const s = useApp();
  const list = useMemo(() => {
    const favs = s.loops.filter((l) => l.favorite && l.id !== s.meta.id).map((l) => ({ name: l.name, params: l.params }));
    return [{ name: s.meta.name, params: s.params }, ...favs];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [idx, setIdx] = useState(0);
  const [hint, setHint] = useState(true);
  const [idle, setIdle] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const item = list[idx];
  const ratio = item.params.aspect === '16:9' ? 16 / 9 : 9 / 16;
  const { w, h } = useFit(ref, ratio);

  useEffect(() => {
    const el = ref.current!;
    el.requestFullscreen?.().catch(() => {});
    const exit = () => {
      if (!document.fullscreenElement) s.setProjecting(false);
    };
    document.addEventListener('fullscreenchange', exit);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') s.setProjecting(false);
      if (e.key === 'ArrowRight') setIdx((i) => (i + 1) % list.length);
      if (e.key === 'ArrowLeft') setIdx((i) => (i - 1 + list.length) % list.length);
    };
    window.addEventListener('keydown', key);
    const t = setTimeout(() => setHint(false), 3500);
    return () => {
      document.removeEventListener('fullscreenchange', exit);
      window.removeEventListener('keydown', key);
      clearTimeout(t);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let t: number;
    const move = () => {
      setIdle(false);
      clearTimeout(t);
      t = window.setTimeout(() => setIdle(true), 1800);
    };
    move();
    window.addEventListener('mousemove', move);
    return () => {
      window.removeEventListener('mousemove', move);
      clearTimeout(t);
    };
  }, []);

  return (
    <div className={'projection' + (idle ? ' idle' : '')} ref={ref} onDoubleClick={() => s.setProjecting(false)}>
      <div className="frame" style={{ width: w, height: h }}>
        {w > 0 && <LiveLoop key={idx} params={item.params} maxLong={3840} />}
      </div>
      <div className={'proj-hint' + (hint || !idle ? ' show' : '')}>
        <strong>{item.name}</strong>
        <span>
          Esc para salir{list.length > 1 ? ` · ← → favoritos (${idx + 1}/${list.length})` : ''}
        </span>
      </div>
    </div>
  );
}
