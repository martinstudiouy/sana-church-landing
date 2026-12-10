import { sortDarkToLight } from '../engine/types';
import type { BrandKit } from './repo';

export const SANA_LOGO_URL = `${import.meta.env.BASE_URL}brand/logo-sanachurch-blanco.png`;

export interface LogoImage {
  image: HTMLImageElement;
  aspect: number;
}

const cache = new Map<string, Promise<LogoImage>>();

export function logoSrc(kit: BrandKit) {
  return kit.logoDataUrl || SANA_LOGO_URL;
}

export function loadLogo(kit: BrandKit): Promise<LogoImage> {
  const src = logoSrc(kit);
  let p = cache.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve({ image: img, aspect: img.naturalWidth / img.naturalHeight });
      img.onerror = reject;
      img.src = src;
    });
    cache.set(src, p);
  }
  return p;
}

/** Color con el que se tiñe el logo: el más claro del kit (crema en Sana). */
export function logoColor(kit: BrandKit) {
  return sortDarkToLight(kit.colors).at(-1) ?? '#F5E2C4';
}

const registered = new Set<string>();
export async function registerFonts(kit: BrandKit) {
  for (const f of kit.customFonts) {
    if (registered.has(f.name)) continue;
    try {
      const face = new FontFace(f.name, `url(${f.dataUrl})`);
      await face.load();
      document.fonts.add(face);
      registered.add(f.name);
    } catch (e) {
      console.warn('No se pudo cargar la fuente', f.name, e);
    }
  }
}

export const BUILTIN_FONTS = ['Open Sauce One', 'Raleway', 'Georgia', 'Helvetica Neue', 'Arial'];
