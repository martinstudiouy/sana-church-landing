import { DEFAULT_PARAMS, type LoopParams } from '../engine/types';

export interface Moment {
  id: string;
  name: string;
  mood: string;
  params: Partial<LoopParams>;
}

// Presets por momento del servicio. Los colores van siempre de oscuro a claro.
export const MOMENTS: Moment[] = [
  {
    id: 'alabanza',
    name: 'Alabanza',
    mood: 'Energía y colores cálidos',
    params: {
      style: 'luz',
      colors: ['#120302', '#951711', '#BB4915', '#E2832F', '#F5E2C4'],
      speed: 1.2,
      intensity: 0.85,
      brightness: 0.6,
      blur: 0.15,
      grain: 0.12,
      vignette: 0.45,
    },
  },
  {
    id: 'adoracion',
    name: 'Adoración',
    mood: 'Calma y tonos profundos',
    params: {
      style: 'gradiente',
      colors: ['#050208', '#1a0a24', '#4a0a07', '#951711', '#EBAC72'],
      speed: 0.45,
      intensity: 0.55,
      brightness: 0.45,
      blur: 0.35,
      grain: 0.12,
      vignette: 0.6,
    },
  },
  {
    id: 'palabra',
    name: 'Palabra',
    mood: 'Sobrio y neutro',
    params: {
      style: 'grano',
      colors: ['#0b0a09', '#1d1b19', '#34302c', '#6d655c', '#cfc4b5'],
      speed: 0.3,
      intensity: 0.35,
      brightness: 0.45,
      blur: 0.1,
      grain: 0.2,
      vignette: 0.6,
    },
  },
  {
    id: 'santa-cena',
    name: 'Santa Cena',
    mood: 'Vino y dorado',
    params: {
      style: 'bokeh',
      colors: ['#0A0203', '#3d0608', '#951711', '#B8862E', '#EBC47A'],
      speed: 0.5,
      intensity: 0.6,
      brightness: 0.5,
      blur: 0.12,
      grain: 0.1,
      vignette: 0.55,
    },
  },
  {
    id: 'bautismo',
    name: 'Bautismo',
    mood: 'Agua y celestes',
    params: {
      style: 'ondas',
      colors: ['#020d18', '#06304d', '#0f6b8f', '#5fb3d1', '#d9f1f7'],
      speed: 0.6,
      intensity: 0.65,
      brightness: 0.55,
      blur: 0.1,
      grain: 0.08,
      vignette: 0.45,
    },
  },
];

export function paramsForMoment(m: Moment, base: LoopParams = DEFAULT_PARAMS): LoopParams {
  return {
    ...base,
    ...m.params,
    lyrics: { ...base.lyrics },
    logo: { ...base.logo },
  } as LoopParams;
}
