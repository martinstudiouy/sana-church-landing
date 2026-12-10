import type { StyleId } from './styles';

export type Aspect = '16:9' | '9:16';
export type Duration = 10 | 15 | 30;
export type LyricsPosition = 'arriba' | 'centro' | 'abajo';
export type LogoTint = 'marca' | 'blanco' | 'original';

export interface LyricsSettings {
  enabled: boolean;
  calm: number; // 0..1 cuánto se calma el fondo
  text: string;
  font: string;
  size: number; // px a 1080 de alto
  weight: number;
  shadow: number; // 0..1
  position: LyricsPosition;
  uppercase: boolean;
  showSafe: boolean;
}

export interface LogoSettings {
  enabled: boolean;
  size: number; // ancho relativo a la altura (0.2..1)
  glow: number; // 0..1
  tint: LogoTint;
}

export interface LoopParams {
  style: StyleId;
  colors: string[]; // 5 colores, de oscuro a claro
  speed: number; // 0.1..2
  intensity: number; // 0..1
  brightness: number; // 0..1 (0.5 neutro)
  blur: number; // 0..1
  grain: number; // 0..1
  vignette: number; // 0..1
  scale: number; // 0.5..2
  seed: number;
  aspect: Aspect;
  duration: Duration;
  lyrics: LyricsSettings;
  logo: LogoSettings;
}

export const DEFAULT_LYRICS: LyricsSettings = {
  enabled: false,
  calm: 0.6,
  text: 'Santo, santo, santo\nes el Señor',
  font: 'Open Sauce One',
  size: 84,
  weight: 700,
  shadow: 0.5,
  position: 'centro',
  uppercase: false,
  showSafe: true,
};

export const DEFAULT_LOGO: LogoSettings = { enabled: false, size: 0.55, glow: 0.5, tint: 'marca' };

export const DEFAULT_PARAMS: LoopParams = {
  style: 'gradiente',
  colors: ['#0A0203', '#4a0a07', '#951711', '#BB4915', '#EBAC72'],
  speed: 0.6,
  intensity: 0.6,
  brightness: 0.5,
  blur: 0.2,
  grain: 0.15,
  vignette: 0.5,
  scale: 1,
  seed: 0,
  aspect: '16:9',
  duration: 15,
  lyrics: DEFAULT_LYRICS,
  logo: DEFAULT_LOGO,
};

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function sortDarkToLight(colors: string[]) {
  return [...colors].sort((a, b) => luminance(a) - luminance(b));
}

export function sizeFor(aspect: Aspect, base = 1080): [number, number] {
  const long = Math.round((base * 16) / 9);
  return aspect === '16:9' ? [long, base] : [base, long];
}
