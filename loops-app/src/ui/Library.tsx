import { useMemo, useState } from 'react';
import { useApp } from '../store';
import type { SavedLoop } from '../data/repo';

function LoopCard({ l, folders }: { l: SavedLoop; folders: string[] }) {
  const s = useApp();
  const [name, setName] = useState(l.name);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="card lib-card">
      <button className="thumb" onClick={() => s.openLoop(l)} title="Abrir en el editor">
        <img src={l.thumb} alt="" className={l.params.aspect === '9:16' ? 'vertical' : ''} />
        <span className="badge">
          {l.params.aspect} · {l.params.duration} s
        </span>
      </button>
      <div className="lib-row">
        <input
          className="card-name-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() && name !== l.name && s.updateLoop(l.id, { name: name.trim() })}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          aria-label="Renombrar"
        />
        <button className={'star' + (l.favorite ? ' on' : '')} onClick={() => s.updateLoop(l.id, { favorite: !l.favorite })} title="Favorito">
          ★
        </button>
      </div>
      <div className="lib-row">
        <select value={l.folder} onChange={(e) => s.updateLoop(l.id, { folder: e.target.value })} aria-label="Serie o evento">
          {folders.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <button className="icon-btn" onClick={() => s.duplicateLoop(l.id)} title="Duplicar">
          Duplicar
        </button>
        {confirm ? (
          <button className="icon-btn danger" onClick={() => s.removeLoop(l.id)} onMouseLeave={() => setConfirm(false)}>
            ¿Borrar?
          </button>
        ) : (
          <button className="icon-btn" onClick={() => setConfirm(true)} title="Borrar">
            Borrar
          </button>
        )}
      </div>
    </div>
  );
}

export function Library() {
  const s = useApp();
  const [filter, setFilter] = useState<string>('__all');
  const [q, setQ] = useState('');
  const [newFolder, setNewFolder] = useState('');
  const [extraFolders, setExtraFolders] = useState<string[]>([]);
  const folders = useMemo(
    () => [...new Set(['General', 'Servicio sábado', 'Tienda del Encuentro', ...s.loops.map((l) => l.folder), ...extraFolders])],
    [s.loops, extraFolders],
  );
  const shown = s.loops.filter(
    (l) =>
      (filter === '__all' || (filter === '__fav' ? l.favorite : l.folder === filter)) &&
      (!q || l.name.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <div className="library">
      <header className="page-head">
        <div>
          <h1>Biblioteca</h1>
          <p className="lead">Tus loops guardados en esta compu, ordenados por serie o evento.</p>
        </div>
        <input className="search" placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} />
      </header>
      <div className="chips folders">
        <button className={'chip' + (filter === '__all' ? ' on' : '')} onClick={() => setFilter('__all')}>
          Todos <em>{s.loops.length}</em>
        </button>
        <button className={'chip' + (filter === '__fav' ? ' on' : '')} onClick={() => setFilter('__fav')}>
          ★ Favoritos
        </button>
        {folders.map((f) => (
          <button key={f} className={'chip' + (filter === f ? ' on' : '')} onClick={() => setFilter(f)}>
            {f} <em>{s.loops.filter((l) => l.folder === f).length}</em>
          </button>
        ))}
        <form
          className="new-folder"
          onSubmit={(e) => {
            e.preventDefault();
            if (newFolder.trim()) setExtraFolders((x) => [...x, newFolder.trim()]);
            setNewFolder('');
          }}
        >
          <input placeholder="+ Nueva serie o evento" value={newFolder} onChange={(e) => setNewFolder(e.target.value)} />
        </form>
      </div>
      {shown.length === 0 ? (
        <div className="empty">
          <p>Todavía no hay loops acá.</p>
          <button className="btn btn-primary" onClick={() => s.go('inicio')}>
            Crear un loop
          </button>
        </div>
      ) : (
        <div className="grid lib-grid">
          {shown.map((l) => (
            <LoopCard key={l.id + l.updatedAt} l={l} folders={folders} />
          ))}
        </div>
      )}
    </div>
  );
}
