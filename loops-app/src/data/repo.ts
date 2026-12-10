import Dexie, { type Table } from 'dexie';
import type { LoopParams } from '../engine/types';

export interface SavedLoop {
  id: string;
  name: string;
  folder: string; // serie o evento
  favorite: boolean;
  params: LoopParams;
  thumb: string; // dataURL JPEG chico
  createdAt: number;
  updatedAt: number;
}

export interface CustomFont {
  name: string;
  dataUrl: string;
}

export interface BrandKit {
  id: string;
  name: string;
  logoDataUrl: string | null; // null = logo oficial de Sana
  colors: string[];
  headingFont: string;
  bodyFont: string;
  customFonts: CustomFont[];
  updatedAt: number;
}

export const SANA_BRAND: BrandKit = {
  id: 'default',
  name: 'Sana Church',
  logoDataUrl: null,
  colors: ['#0A0203', '#4a0a07', '#951711', '#EBAC72', '#F5E2C4'],
  headingFont: 'Open Sauce One',
  bodyFont: 'Raleway',
  customFonts: [],
  updatedAt: 0,
};

// Capa "repositorio": las pantallas sólo hablan con estas interfaces.
// Para pasar a cuentas y nube, se implementan con un backend (p. ej. Supabase)
// y se cambia la exportación de `repo` al final de este archivo.
export interface LoopRepository {
  list(): Promise<SavedLoop[]>;
  get(id: string): Promise<SavedLoop | undefined>;
  put(loop: SavedLoop): Promise<void>;
  remove(id: string): Promise<void>;
}
export interface BrandRepository {
  get(): Promise<BrandKit>;
  put(kit: BrandKit): Promise<void>;
}

class SanaLoopsDB extends Dexie {
  loops!: Table<SavedLoop, string>;
  brand!: Table<BrandKit, string>;
  constructor() {
    super('sana-loops');
    this.version(1).stores({
      loops: 'id, folder, favorite, updatedAt',
      brand: 'id',
    });
  }
}

const db = new SanaLoopsDB();

const localLoops: LoopRepository = {
  list: () => db.loops.orderBy('updatedAt').reverse().toArray(),
  get: (id) => db.loops.get(id),
  put: async (loop) => {
    await db.loops.put(loop);
  },
  remove: (id) => db.loops.delete(id),
};

const localBrand: BrandRepository = {
  get: async () => (await db.brand.get('default')) ?? SANA_BRAND,
  put: async (kit) => {
    await db.brand.put({ ...kit, id: 'default' });
  },
};

export const repo = { loops: localLoops, brand: localBrand };

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
