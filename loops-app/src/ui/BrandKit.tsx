import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { SANA_BRAND, type BrandKit as Kit } from '../data/repo';
import { BUILTIN_FONTS, logoSrc } from '../data/brand';
import { ColorRow, Field } from './controls';

const readAsDataUrl = (f: File) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(f);
  });

export function BrandKit() {
  const s = useApp();
  const [kit, setKit] = useState<Kit>(s.brand);
  useEffect(() => setKit(s.brand), [s.brand]);
  const fonts = [...BUILTIN_FONTS, ...kit.customFonts.map((f) => f.name)];
  const dirty = JSON.stringify(kit) !== JSON.stringify(s.brand);

  return (
    <div className="brandkit">
      <header className="page-head">
        <div>
          <h1>Kit de marca</h1>
          <p className="lead">Logo, colores y tipografías que se aplican con un clic a cualquier loop.</p>
        </div>
        <div className="actions">
          <button className="btn btn-ghost" onClick={() => setKit({ ...SANA_BRAND })}>
            Restaurar Sana Church
          </button>
          <button className="btn btn-primary" disabled={!dirty} onClick={() => s.saveBrand(kit)}>
            Guardar kit
          </button>
        </div>
      </header>
      <div className="kit-grid">
        <section className="kit-card">
          <h3>Logo</h3>
          <div className="logo-preview">
            <img src={logoSrc(kit)} alt="Logo" />
          </div>
          <p className="note">PNG con fondo transparente, idealmente blanco. Se usa en el modo “Logo al centro”.</p>
          <label className="btn wide">
            Cargar otro logo
            <input
              type="file"
              accept="image/png,image/svg+xml,image/webp"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setKit({ ...kit, logoDataUrl: await readAsDataUrl(f) });
              }}
            />
          </label>
          {kit.logoDataUrl && (
            <button className="btn btn-ghost wide" onClick={() => setKit({ ...kit, logoDataUrl: null })}>
              Usar el logo de Sana
            </button>
          )}
        </section>
        <section className="kit-card">
          <h3>Colores</h3>
          <Field label="Nombre de la marca">
            <input value={kit.name} onChange={(e) => setKit({ ...kit, name: e.target.value })} />
          </Field>
          <Field label="Paleta de marca">
            <ColorRow colors={kit.colors} onChange={(colors) => setKit({ ...kit, colors })} />
          </Field>
          <div className="pill-preview" style={{ background: `linear-gradient(90deg, ${kit.colors.join(',')})` }} />
          <p className="note">Al aplicarlos a un loop se ordenan solos de oscuro a claro.</p>
        </section>
        <section className="kit-card">
          <h3>Tipografías</h3>
          <Field label="Títulos y letras">
            <select value={kit.headingFont} onChange={(e) => setKit({ ...kit, headingFont: e.target.value })}>
              {fonts.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </Field>
          <Field label="Textos secundarios">
            <select value={kit.bodyFont} onChange={(e) => setKit({ ...kit, bodyFont: e.target.value })}>
              {fonts.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </Field>
          <p className="font-sample" style={{ fontFamily: `"${kit.headingFont}"` }}>
            Santo es el Señor
          </p>
          <label className="btn wide">
            Cargar fuente (.woff2, .ttf, .otf)
            <input
              type="file"
              accept=".woff2,.woff,.ttf,.otf"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const name = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
                setKit({ ...kit, customFonts: [...kit.customFonts.filter((x) => x.name !== name), { name, dataUrl: await readAsDataUrl(f) }] });
              }}
            />
          </label>
        </section>
      </div>
    </div>
  );
}
