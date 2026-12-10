import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { LoopRenderer } from './renderer';
import type { LoopParams } from './types';

export interface ExportOptions {
  params: LoopParams;
  width: number;
  height: number;
  fps?: number;
  logo: { image: TexImageSource; aspect: number } | null;
  logoColor: string;
  onProgress?: (done: number, total: number) => void;
  signal?: AbortSignal;
}

// Preferimos perfil High (mejor calidad en degradados); Baseline sólo como último recurso.
const CODECS_HD = ['avc1.640028', 'avc1.64002a', 'avc1.4d0028', 'avc1.42002a', 'avc1.42001f'];
const CODECS_4K = ['avc1.640033', 'avc1.640034', 'avc1.4d0033', 'avc1.420033'];

export function webCodecsAvailable() {
  return typeof window !== 'undefined' && 'VideoEncoder' in window && 'VideoFrame' in window;
}

function bitrateFor(w: number, h: number) {
  // generoso: los degradados suaves sufren banding con bitrates bajos
  return Math.round(w * h * 30 * 0.36);
}

export async function pickCodec(width: number, height: number, fps = 30): Promise<VideoEncoderConfig | null> {
  if (!webCodecsAvailable()) return null;
  const order = width * height > 2_100_000 ? CODECS_4K : CODECS_HD;
  for (const codec of order) {
    const cfg: VideoEncoderConfig = {
      codec,
      width,
      height,
      bitrate: bitrateFor(width, height),
      framerate: fps,
      bitrateMode: 'variable',
      latencyMode: 'quality',
      avc: { format: 'avc' },
    };
    try {
      const res = await VideoEncoder.isConfigSupported(cfg);
      if (res.supported) return cfg;
    } catch {
      /* siguiente */
    }
  }
  return null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Renderiza cuadro por cuadro (fase i/N, i = 0..N-1) y codifica H.264 en MP4.
 * Como el cuadro N sería idéntico al 0, el archivo repite sin corte.
 */
export async function exportMp4(opts: ExportOptions): Promise<Blob> {
  const { params, width, height } = opts;
  const fps = opts.fps ?? 30;
  const cfg = await pickCodec(width, height, fps);
  if (!cfg) throw new Error('Este navegador no puede codificar H.264 en esta resolución. Probá con Chrome o Edge actualizados.');

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const renderer = new LoopRenderer(canvas, { preserve: true });
  if (opts.logo) renderer.setLogo(opts.logo.image, opts.logo.aspect);

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width, height, frameRate: fps },
    fastStart: 'in-memory',
  });
  let failure: unknown = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => (failure = e),
  });
  encoder.configure(cfg);

  const total = params.duration * fps;
  const frameUs = 1_000_000 / fps;
  try {
    for (let i = 0; i < total; i++) {
      if (opts.signal?.aborted) throw new DOMException('Cancelado', 'AbortError');
      if (failure) throw failure;
      renderer.render(params, { phase: i / total, frame: i, logoColor: opts.logoColor });
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * frameUs), duration: Math.round(frameUs) });
      encoder.encode(frame, { keyFrame: i % (fps * 5) === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 6) await sleep(2);
      if (i % 5 === 0) {
        opts.onProgress?.(i, total);
        await sleep(0);
      }
    }
    await encoder.flush();
    if (failure) throw failure;
    muxer.finalize();
    opts.onProgress?.(total, total);
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  } finally {
    if (encoder.state !== 'closed') encoder.close();
    renderer.dispose();
  }
}

export async function exportPng(opts: Omit<ExportOptions, 'onProgress' | 'signal'> & { phase: number }): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = opts.width;
  canvas.height = opts.height;
  const renderer = new LoopRenderer(canvas, { preserve: true });
  if (opts.logo) renderer.setLogo(opts.logo.image, opts.logo.aspect);
  renderer.render(opts.params, { phase: opts.phase, frame: 0, logoColor: opts.logoColor });
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('PNG'))), 'image/png'));
  renderer.dispose();
  return blob;
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
