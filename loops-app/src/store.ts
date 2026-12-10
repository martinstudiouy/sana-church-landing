import { create } from 'zustand';
import { DEFAULT_PARAMS, sortDarkToLight, type LogoSettings, type LoopParams, type LyricsSettings } from './engine/types';
import { paramsForMoment, type Moment } from './data/presets';
import { repo, SANA_BRAND, uid, type BrandKit, type SavedLoop } from './data/repo';
import { loadLogo, logoColor, registerFonts } from './data/brand';
import { renderThumb } from './engine/thumbs';

export type View = 'inicio' | 'editor' | 'biblioteca' | 'marca';

interface CurrentMeta {
  id: string | null;
  name: string;
  folder: string;
  favorite: boolean;
}

interface State {
  view: View;
  params: LoopParams;
  meta: CurrentMeta;
  dirty: boolean;
  brand: BrandKit;
  loops: SavedLoop[];
  projecting: boolean;
  exportOpen: boolean;
  toast: string | null;

  go: (v: View) => void;
  set: (patch: Partial<LoopParams>) => void;
  setLyrics: (patch: Partial<LyricsSettings>) => void;
  setLogo: (patch: Partial<LogoSettings>) => void;
  setMeta: (patch: Partial<CurrentMeta>) => void;
  startMoment: (m: Moment) => void;
  startBlank: () => void;
  openLoop: (l: SavedLoop) => void;
  applyBrandColors: () => void;
  save: (asCopy?: boolean) => Promise<void>;
  refresh: () => Promise<void>;
  updateLoop: (id: string, patch: Partial<SavedLoop>) => Promise<void>;
  duplicateLoop: (id: string) => Promise<void>;
  removeLoop: (id: string) => Promise<void>;
  loadBrand: () => Promise<void>;
  saveBrand: (kit: BrandKit) => Promise<void>;
  setProjecting: (on: boolean) => void;
  setExportOpen: (on: boolean) => void;
  notify: (msg: string) => void;
}

const fromHash = (): View => {
  const h = location.hash.replace('#/', '') as View;
  return ['inicio', 'editor', 'biblioteca', 'marca'].includes(h) ? h : 'inicio';
};

let toastTimer: number | undefined;

export const useApp = create<State>((set, get) => ({
  view: fromHash(),
  params: DEFAULT_PARAMS,
  meta: { id: null, name: 'Loop sin nombre', folder: 'General', favorite: false },
  dirty: false,
  brand: SANA_BRAND,
  loops: [],
  projecting: false,
  exportOpen: false,
  toast: null,

  go: (v) => {
    if (location.hash !== '#/' + v) location.hash = '#/' + v;
    set({ view: v });
  },
  set: (patch) => set((s) => ({ params: { ...s.params, ...patch }, dirty: true })),
  setLyrics: (patch) => set((s) => ({ params: { ...s.params, lyrics: { ...s.params.lyrics, ...patch } }, dirty: true })),
  setLogo: (patch) => set((s) => ({ params: { ...s.params, logo: { ...s.params.logo, ...patch } }, dirty: true })),
  setMeta: (patch) => set((s) => ({ meta: { ...s.meta, ...patch }, dirty: true })),

  startMoment: (m) => {
    const { brand } = get();
    const params = paramsForMoment(m);
    params.lyrics = { ...params.lyrics, font: brand.headingFont };
    set({
      params,
      meta: { id: null, name: m.name, folder: 'General', favorite: false },
      dirty: false,
    });
    get().go('editor');
  },
  startBlank: () => {
    const { brand } = get();
    set({
      params: { ...DEFAULT_PARAMS, colors: sortDarkToLight(brand.colors), lyrics: { ...DEFAULT_PARAMS.lyrics, font: brand.headingFont } },
      meta: { id: null, name: 'Loop sin nombre', folder: 'General', favorite: false },
      dirty: false,
    });
    get().go('editor');
  },
  openLoop: (l) => {
    set({
      params: structuredClone(l.params),
      meta: { id: l.id, name: l.name, folder: l.folder, favorite: l.favorite },
      dirty: false,
    });
    get().go('editor');
  },
  applyBrandColors: () => {
    get().set({ colors: sortDarkToLight(get().brand.colors) });
    get().notify('Colores de marca aplicados');
  },

  save: async (asCopy) => {
    const { params, meta, brand } = get();
    const logo = params.logo.enabled ? await loadLogo(brand).catch(() => null) : null;
    const thumb = renderThumb(params, logo, logoColor(brand));
    const now = Date.now();
    const existing = meta.id && !asCopy ? get().loops.find((l) => l.id === meta.id) : undefined;
    const loop: SavedLoop = {
      id: existing?.id ?? uid(),
      name: asCopy ? meta.name + ' (copia)' : meta.name,
      folder: meta.folder || 'General',
      favorite: meta.favorite,
      params: structuredClone(params),
      thumb,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await repo.loops.put(loop);
    set({ meta: { id: loop.id, name: loop.name, folder: loop.folder, favorite: loop.favorite }, dirty: false });
    await get().refresh();
    get().notify('Guardado en la biblioteca');
  },
  refresh: async () => set({ loops: await repo.loops.list() }),
  updateLoop: async (id, patch) => {
    const l = await repo.loops.get(id);
    if (!l) return;
    await repo.loops.put({ ...l, ...patch, updatedAt: Date.now() });
    if (get().meta.id === id) {
      const m = get().meta;
      set({ meta: { ...m, name: patch.name ?? m.name, folder: patch.folder ?? m.folder, favorite: patch.favorite ?? m.favorite } });
    }
    await get().refresh();
  },
  duplicateLoop: async (id) => {
    const l = await repo.loops.get(id);
    if (!l) return;
    const now = Date.now();
    await repo.loops.put({ ...l, id: uid(), name: l.name + ' (copia)', favorite: false, createdAt: now, updatedAt: now });
    await get().refresh();
    get().notify('Loop duplicado');
  },
  removeLoop: async (id) => {
    await repo.loops.remove(id);
    if (get().meta.id === id) set({ meta: { ...get().meta, id: null } });
    await get().refresh();
  },
  loadBrand: async () => {
    const kit = await repo.brand.get();
    await registerFonts(kit);
    set({ brand: kit });
  },
  saveBrand: async (kit) => {
    const next = { ...kit, updatedAt: Date.now() };
    await repo.brand.put(next);
    await registerFonts(next);
    set({ brand: next });
    get().notify('Kit de marca guardado');
  },
  setProjecting: (on) => set({ projecting: on }),
  setExportOpen: (on) => set({ exportOpen: on }),
  notify: (msg) => {
    set({ toast: msg });
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => set({ toast: null }), 2400);
  },
}));

window.addEventListener('hashchange', () => {
  const v = fromHash();
  if (useApp.getState().view !== v) useApp.setState({ view: v });
});
