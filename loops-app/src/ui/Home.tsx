import { useMemo } from 'react';
import { useApp } from '../store';
import { MOMENTS, paramsForMoment } from '../data/presets';
import { renderThumb } from '../engine/thumbs';
import { logoColor } from '../data/brand';

export function Home() {
  const s = useApp();
  const thumbs = useMemo(() => {
    const out: Record<string, string> = {};
    for (const m of MOMENTS) {
      try {
        out[m.id] = renderThumb(paramsForMoment(m), null, logoColor(s.brand), 520);
      } catch {
        out[m.id] = '';
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const recent = s.loops.slice(0, 4);
  return (
    <div className="home">
      <header className="home-head">
        <p className="eyebrow">Sana Loops</p>
        <h1>¿Qué momento del servicio es?</h1>
        <p className="lead">Elegí un momento, ajustá los colores y exportá un loop sin corte en menos de dos minutos.</p>
      </header>
      <div className="moments">
        {MOMENTS.map((m) => (
          <button key={m.id} className="moment" onClick={() => s.startMoment(m)}>
            <img src={thumbs[m.id]} alt="" />
            <span className="moment-txt">
              <strong>{m.name}</strong>
              <small>{m.mood}</small>
            </span>
          </button>
        ))}
        <button className="moment blank" onClick={s.startBlank}>
          <span className="plus">+</span>
          <span className="moment-txt">
            <strong>Empezar de cero</strong>
            <small>Con los colores de tu marca</small>
          </span>
        </button>
      </div>
      {recent.length > 0 && (
        <section className="recent">
          <div className="row-head">
            <h2>Últimos loops</h2>
            <button className="link" onClick={() => s.go('biblioteca')}>
              Ver biblioteca →
            </button>
          </div>
          <div className="grid">
            {recent.map((l) => (
              <button key={l.id} className="card" onClick={() => s.openLoop(l)}>
                <div className="thumb">
                  <img src={l.thumb} alt="" />
                </div>
                <span className="card-name">{l.name}</span>
                <small>{l.folder}</small>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
