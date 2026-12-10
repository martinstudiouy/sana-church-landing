import { useEffect, useRef, useState } from 'react';
import { useApp } from '../store';
import { download, exportMp4, exportPng, pickCodec, webCodecsAvailable } from '../engine/exporter';
import { sizeFor, type Aspect, type Duration } from '../engine/types';
import { Field, Segmented } from './controls';
import { loadLogo, logoColor } from '../data/brand';

type Format = 'mp4' | 'png';
type Res = '1080' | '2160';

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'loop';

export function ExportDialog() {
  const s = useApp();
  const [format, setFormat] = useState<Format>('mp4');
  const [aspect, setAspect] = useState<Aspect>(s.params.aspect);
  const [duration, setDuration] = useState<Duration>(s.params.duration);
  const [res, setRes] = useState<Res>('1080');
  const [can4k, setCan4k] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const t0 = useRef(0);
  const [eta, setEta] = useState<string>('');
  const hasCodecs = webCodecsAvailable();

  useEffect(() => {
    const [w, h] = sizeFor(aspect, 2160);
    pickCodec(w, h).then((c) => setCan4k(!!c));
  }, [aspect]);

  const close = () => {
    abortRef.current?.abort();
    s.setExportOpen(false);
  };

  const run = async () => {
    setError(null);
    setDone(null);
    const [w, h] = sizeFor(aspect, res === '2160' ? 2160 : 1080);
    const params = { ...s.params, aspect, duration };
    const logo = params.logo.enabled ? await loadLogo(s.brand).catch(() => null) : null;
    const base = `${slug(s.meta.name)}-${w}x${h}`;
    try {
      if (format === 'png') {
        const blob = await exportPng({ params, width: w, height: h, logo, logoColor: logoColor(s.brand), phase: 0.15 });
        download(blob, base + '.png');
        setDone(base + '.png');
        return;
      }
      const ac = new AbortController();
      abortRef.current = ac;
      setProgress(0);
      t0.current = performance.now();
      const blob = await exportMp4({
        params,
        width: w,
        height: h,
        logo,
        logoColor: logoColor(s.brand),
        signal: ac.signal,
        onProgress: (d, total) => {
          setProgress(d / total);
          const el = (performance.now() - t0.current) / 1000;
          if (d > 10) setEta(`quedan ~${Math.max(1, Math.round((el / d) * (total - d)))} s`);
        },
      });
      const name = `${base}-${duration}s.mp4`;
      download(blob, name);
      setDone(name);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message || String(e));
    } finally {
      setProgress(null);
      setEta('');
      abortRef.current = null;
    }
  };

  const busy = progress !== null;
  return (
    <div className="modal-back" onClick={(e) => e.target === e.currentTarget && !busy && close()}>
      <div className="modal">
        <h2>Exportar</h2>
        <Field label="Formato">
          <Segmented
            value={format}
            options={[
              { value: 'mp4', label: 'Video MP4 (H.264)' },
              { value: 'png', label: 'Imagen PNG' },
            ]}
            onChange={setFormat}
          />
        </Field>
        <Field label="Orientación">
          <Segmented
            value={aspect}
            options={[
              { value: '16:9', label: 'Horizontal · pantallas y transmisión' },
              { value: '9:16', label: 'Vertical · historias y reels' },
            ]}
            onChange={setAspect}
          />
        </Field>
        {format === 'mp4' && (
          <Field label="Duración del loop">
            <Segmented
              value={duration}
              options={[
                { value: 10, label: '10 s' },
                { value: 15, label: '15 s' },
                { value: 30, label: '30 s' },
              ]}
              onChange={setDuration}
            />
          </Field>
        )}
        <Field label="Resolución">
          <Segmented
            value={res}
            options={[
              { value: '1080', label: aspect === '16:9' ? '1920 × 1080' : '1080 × 1920' },
              { value: '2160', label: can4k || format === 'png' ? '4K' : '4K (no disponible)' },
            ]}
            onChange={(v) => (v === '2160' && !can4k && format === 'mp4' ? null : setRes(v))}
          />
        </Field>
        {format === 'mp4' && !hasCodecs && (
          <p className="warn">Este navegador no permite exportar video. Abrí Sana Loops en Chrome o Edge actualizados.</p>
        )}
        {error && <p className="warn">{error}</p>}
        {busy && (
          <div className="progress">
            <div style={{ width: `${(progress ?? 0) * 100}%` }} />
            <span>
              Renderizando {Math.round((progress ?? 0) * 100)}% {eta && `· ${eta}`}
            </span>
          </div>
        )}
        {done && <p className="ok">Listo: {done} se descargó.</p>}
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={close}>
            {busy ? 'Cancelar' : 'Cerrar'}
          </button>
          <button className="btn btn-primary" disabled={busy || (format === 'mp4' && !hasCodecs)} onClick={run}>
            {busy ? 'Exportando…' : format === 'mp4' ? `Exportar ${duration} s` : 'Descargar PNG'}
          </button>
        </div>
      </div>
    </div>
  );
}
