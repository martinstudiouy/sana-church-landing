import { LoopRenderer } from './renderer';
import type { LoopParams } from './types';
import type { LogoImage } from '../data/brand';

let renderer: LoopRenderer | null = null;
let canvas: HTMLCanvasElement | null = null;

/** Miniatura estática (JPEG) de un loop. Usa un único contexto WebGL compartido. */
export function renderThumb(params: LoopParams, logo: LogoImage | null, logoColor: string, width = 360): string {
  if (!canvas) {
    canvas = document.createElement('canvas');
    renderer = new LoopRenderer(canvas, { preserve: true });
  }
  const vertical = params.aspect === '9:16';
  const w = vertical ? Math.round((width * 9) / 16) : width;
  const h = vertical ? width : Math.round((width * 9) / 16);
  renderer!.setSize(w, h);
  renderer!.setLogo(params.logo.enabled && logo ? logo.image : null, logo?.aspect ?? 1);
  renderer!.render(params, { phase: 0.15, frame: 0, logoColor });
  return canvas.toDataURL('image/jpeg', 0.82);
}
