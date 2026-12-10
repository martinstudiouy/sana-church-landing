import { useEffect } from 'react';
import { useApp, type View } from './store';
import { Home } from './ui/Home';
import { Editor } from './ui/Editor';
import { Library } from './ui/Library';
import { BrandKit } from './ui/BrandKit';
import { ExportDialog } from './ui/ExportDialog';
import { Projection } from './ui/Projection';

const NAV: { id: View; label: string }[] = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'editor', label: 'Editor' },
  { id: 'biblioteca', label: 'Biblioteca' },
  { id: 'marca', label: 'Kit de marca' },
];

export default function App() {
  const s = useApp();
  useEffect(() => {
    s.loadBrand();
    s.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => s.go('inicio')}>
          <img src={`${import.meta.env.BASE_URL}brand/isotipo-arbol-blanco.png`} alt="" />
          <span className="wordmark">
            SANA <b>LOOPS</b>
          </span>
        </button>
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={s.view === n.id ? 'on' : ''} onClick={() => s.go(n.id)}>
              {n.label}
            </button>
          ))}
        </nav>
      </header>
      <main className={'main main-' + s.view}>
        {s.view === 'inicio' && <Home />}
        {s.view === 'editor' && <Editor />}
        {s.view === 'biblioteca' && <Library />}
        {s.view === 'marca' && <BrandKit />}
      </main>
      {s.exportOpen && <ExportDialog />}
      {s.projecting && <Projection />}
      {s.toast && <div className="toast">{s.toast}</div>}
    </div>
  );
}
