import { useMemo, useRef, useState } from 'react';
import { useApp } from '../store';
import { STYLES } from '../engine/styles';
import { renderThumb } from '../engine/thumbs';
import { LiveLoop } from './LiveLoop';
import { useFit } from './useFit';
import { ColorRow, Field, Segmented, Slider, Toggle } from './controls';
import { MOMENTS } from '../data/presets';
import { BUILTIN_FONTS, logoColor } from '../data/brand';
import type { LoopParams, LyricsSettings } from '../engine/types';

type Tab = 'color' | 'movimiento' | 'letras' | 'marca';

export function LyricsOverlay({ lyrics, w, h }: { lyrics: LyricsSettings; w: number; h: number }) {
  const k = Math.min(w, h) / 1080;
  const safeX = w * 0.1;
  const safeY = h * 0.1;
  const justify = lyrics.position === 'arriba' ? 'flex-start' : lyrics.position === 'abajo' ? 'flex-end' : 'center';
  const sh = lyrics.shadow;
  return (
    <div className="lyrics-layer">
      {lyrics.showSafe && <div className="safe" style={{ left: safeX, right: safeX, top: safeY, bottom: safeY }} />}
      <div className="lyrics-text" style={{ left: safeX, right: safeX, top: safeY, bottom: safeY, justifyContent: justify }}>
        <p
          style={{
            fontFamily: `"${lyrics.font}", "Open Sauce One", sans-serif`,
            fontSize: lyrics.size * k,
            fontWeight: lyrics.weight,
            textTransform: lyrics.uppercase ? 'uppercase' : 'none',
            letterSpacing: lyrics.uppercase ? '0.04em' : '-0.01em',
            textShadow: sh > 0 ? `0 ${2 * k}px ${(6 + 30 * sh) * k}px rgba(0,0,0,${0.3 + 0.6 * sh})` : 'none',
          }}
        >
          {lyrics.text}
        </p>
      </div>
    </div>
  );
}

function StyleList() {
  const params = useApp((s) => s.params);
  const set = useApp((s) => s.set);
  const brand = useApp((s) => s.brand);
  const colorsKey = params.colors.join(',');
  const thumbs = useMemo(() => {
    const out: Record<string, string> = {};
    for (const st of STYLES) {
      const p: LoopParams = { ...params, style: st.id, aspect: '16:9', logo: { ...params.logo, enabled: false }, lyrics: { ...params.lyrics, enabled: false } };
      try {
        out[st.id] = renderThumb(p, null, logoColor(brand), 240);
      } catch {
        out[st.id] = '';
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorsKey]);
  return (
    <aside className="styles-col">
      <h3 className="col-title">Estilo</h3>
      <div className="style-list">
        {STYLES.map((st) => (
          <button key={st.id} className={'style-item' + (params.style === st.id ? ' on' : '')} onClick={() => set({ style: st.id })} title={st.desc}>
            <img src={thumbs[st.id]} alt="" />
            <span>{st.name}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}

function Panel() {
  const [tab, setTab] = useState<Tab>('color');
  const s = useApp();
  const p = s.params;
  const pct = (v: number) => Math.round(v * 100) + '%';
  return (
    <aside className="panel-col">
      <div className="tabs">
        {(['color', 'movimiento', 'letras', 'marca'] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      <div className="panel-body">
        {tab === 'color' && (
          <>
            <Field label="Paleta (de oscuro a claro)">
              <ColorRow colors={p.colors} onChange={(colors) => s.set({ colors })} />
            </Field>
            <button className="btn btn-brand wide" onClick={s.applyBrandColors}>
              Aplicar colores de {s.brand.name}
            </button>
            <Field label="Paletas por momento">
              <div className="chips">
                {MOMENTS.map((m) => (
                  <button key={m.id} className="chip" onClick={() => s.set({ colors: m.params.colors! })}>
                    <span className="chip-dots">
                      {m.params.colors!.slice(1).map((c) => (
                        <i key={c} style={{ background: c }} />
                      ))}
                    </span>
                    {m.name}
                  </button>
                ))}
              </div>
            </Field>
            <Slider label="Brillo" value={p.brightness} onChange={(v) => s.set({ brightness: v })} />
          </>
        )}
        {tab === 'movimiento' && (
          <>
            <Slider label="Velocidad" value={p.speed} min={0.1} max={2} onChange={(v) => s.set({ speed: v })} format={(v) => v.toFixed(1) + '×'} />
            <Slider label="Intensidad" value={p.intensity} onChange={(v) => s.set({ intensity: v })} />
            <Slider label="Escala" value={p.scale} min={0.5} max={2} onChange={(v) => s.set({ scale: v })} format={(v) => v.toFixed(2) + '×'} />
            <Slider label="Desenfoque" value={p.blur} onChange={(v) => s.set({ blur: v })} />
            <Slider label="Grano" value={p.grain} onChange={(v) => s.set({ grain: v })} />
            <Slider label="Viñeta" value={p.vignette} onChange={(v) => s.set({ vignette: v })} />
            <button className="btn wide" onClick={() => s.set({ seed: Math.round(Math.random() * 1000) / 10 })}>
              Otra variación
            </button>
            <p className="note">Todos los movimientos están calculados para que el último cuadro empalme con el primero.</p>
          </>
        )}
        {tab === 'letras' && (
          <>
            <Toggle
              label="Modo fondo para letras"
              hint="Baja el contraste y la velocidad para que la letra se lea bien"
              checked={p.lyrics.enabled}
              onChange={(v) => s.setLyrics({ enabled: v })}
            />
            {p.lyrics.enabled && (
              <>
                <Slider label="Calma del fondo" value={p.lyrics.calm} onChange={(v) => s.setLyrics({ calm: v })} format={pct} />
                <p className="note">La letra de ejemplo es sólo para probar; no se incluye en el video.</p>
                <Field label="Letra de ejemplo">
                  <textarea rows={3} value={p.lyrics.text} onChange={(e) => s.setLyrics({ text: e.target.value })} />
                </Field>
                <Field label="Tipografía">
                  <select value={p.lyrics.font} onChange={(e) => s.setLyrics({ font: e.target.value })}>
                    {[...BUILTIN_FONTS, ...s.brand.customFonts.map((f) => f.name)].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </Field>
                <Slider label="Tamaño" value={p.lyrics.size} min={36} max={160} step={1} onChange={(v) => s.setLyrics({ size: v })} format={(v) => v + ' px'} />
                <Segmented
                  small
                  value={p.lyrics.weight}
                  options={[
                    { value: 400, label: 'Regular' },
                    { value: 500, label: 'Media' },
                    { value: 700, label: 'Negrita' },
                  ]}
                  onChange={(v) => s.setLyrics({ weight: v })}
                />
                <Slider label="Sombra" value={p.lyrics.shadow} onChange={(v) => s.setLyrics({ shadow: v })} />
                <Field label="Posición">
                  <Segmented
                    small
                    value={p.lyrics.position}
                    options={[
                      { value: 'arriba', label: 'Arriba' },
                      { value: 'centro', label: 'Centro' },
                      { value: 'abajo', label: 'Abajo' },
                    ]}
                    onChange={(v) => s.setLyrics({ position: v })}
                  />
                </Field>
                <Toggle label="Mayúsculas" checked={p.lyrics.uppercase} onChange={(v) => s.setLyrics({ uppercase: v })} />
                <Toggle label="Mostrar zona segura" checked={p.lyrics.showSafe} onChange={(v) => s.setLyrics({ showSafe: v })} />
              </>
            )}
          </>
        )}
        {tab === 'marca' && (
          <>
            <button className="btn btn-brand wide" onClick={s.applyBrandColors}>
              Aplicar colores de {s.brand.name}
            </button>
            <Toggle
              label="Logo animado al centro"
              hint="Para pantallas de espera antes y después del servicio"
              checked={p.logo.enabled}
              onChange={(v) => s.setLogo({ enabled: v })}
            />
            {p.logo.enabled && (
              <>
                <Slider label="Tamaño del logo" value={p.logo.size} min={0.2} max={1.1} onChange={(v) => s.setLogo({ size: v })} />
                <Slider label="Resplandor" value={p.logo.glow} onChange={(v) => s.setLogo({ glow: v })} />
                <Field label="Color del logo">
                  <Segmented
                    small
                    value={p.logo.tint}
                    options={[
                      { value: 'marca', label: 'Crema' },
                      { value: 'blanco', label: 'Blanco' },
                      { value: 'original', label: 'Original' },
                    ]}
                    onChange={(v) => s.setLogo({ tint: v })}
                  />
                </Field>
              </>
            )}
            <button className="btn btn-ghost wide" onClick={() => s.go('marca')}>
              Editar kit de marca →
            </button>
          </>
        )}
      </div>
    </aside>
  );
}

function Stage() {
  const params = useApp((s) => s.params);
  const set = useApp((s) => s.set);
  const applyBrandColors = useApp((s) => s.applyBrandColors);
  const brandName = useApp((s) => s.brand.name);
  const ref = useRef<HTMLDivElement>(null);
  const ratio = params.aspect === '16:9' ? 16 / 9 : 9 / 16;
  const { w, h } = useFit(ref, ratio, 8);
  const barRef = useRef<HTMLDivElement>(null);
  return (
    <section className="stage-col">
      <div className="stage-top">
        <Segmented
          small
          value={params.aspect}
          options={[
            { value: '16:9', label: 'Horizontal 16:9' },
            { value: '9:16', label: 'Vertical 9:16' },
          ]}
          onChange={(v) => set({ aspect: v })}
        />
        <Segmented
          small
          value={params.duration}
          options={[
            { value: 10, label: '10 s' },
            { value: 15, label: '15 s' },
            { value: 30, label: '30 s' },
          ]}
          onChange={(v) => set({ duration: v })}
        />
        <button className="btn btn-sm btn-brand" onClick={applyBrandColors}>
          Colores de {brandName}
        </button>
      </div>
      <div className="stage" ref={ref}>
        <div className="frame" style={{ width: w, height: h }}>
          {w > 0 && <LiveLoop params={params} onPhase={(ph) => barRef.current && (barRef.current.style.transform = `scaleX(${ph})`)} />}
          {params.lyrics.enabled && <LyricsOverlay lyrics={params.lyrics} w={w} h={h} />}
          <div className="loopbar">
            <div ref={barRef} />
          </div>
        </div>
      </div>
    </section>
  );
}

function BottomBar() {
  const s = useApp();
  return (
    <footer className="bottombar">
      <div className="meta">
        <input className="name-input" value={s.meta.name} onChange={(e) => s.setMeta({ name: e.target.value })} aria-label="Nombre del loop" />
        <input
          className="folder-input"
          list="folders"
          value={s.meta.folder}
          onChange={(e) => s.setMeta({ folder: e.target.value })}
          aria-label="Serie o evento"
          placeholder="Serie o evento"
        />
        <datalist id="folders">
          {[...new Set(['General', 'Servicio sábado', 'Discipulado jueves', 'Tienda del Encuentro', ...s.loops.map((l) => l.folder)])].map((f) => (
            <option key={f} value={f} />
          ))}
        </datalist>
      </div>
      <div className="actions">
        <button className="btn" onClick={() => s.setProjecting(true)}>
          Proyectar
        </button>
        <button className="btn" onClick={() => s.save()}>
          {s.meta.id ? (s.dirty ? 'Guardar cambios' : 'Guardado ✓') : 'Guardar'}
        </button>
        <button className="btn btn-primary" onClick={() => s.setExportOpen(true)}>
          Exportar
        </button>
      </div>
    </footer>
  );
}

export function Editor() {
  return (
    <div className="editor">
      <StyleList />
      <Stage />
      <Panel />
      <BottomBar />
    </div>
  );
}
