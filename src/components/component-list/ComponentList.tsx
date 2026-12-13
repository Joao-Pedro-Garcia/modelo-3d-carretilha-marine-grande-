import { useMemo, useState } from 'react';
import { GROUPS } from '../../data/components/groups';
import { PARTS } from '../../data/components/parts';
import { INSTALL_COLOR, INSTALL_LABEL, installStatus, useReelStore } from '../../store/useReelStore';
import { ConfBadge } from '../interface/Common';
import type { Confidence } from '../../types';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function ComponentList() {
  const parts = useReelStore((s) => s.parts);
  const selectedId = useReelStore((s) => s.selectedId);
  const select = useReelStore((s) => s.select);
  const toggleHidden = useReelStore((s) => s.toggleHidden);
  const showAll = useReelStore((s) => s.showAll);
  const set = useReelStore((s) => s.set);
  const [q, setQ] = useState('');
  const [conf, setConf] = useState<0 | Confidence>(0);
  const [onlyBearings, setOnlyBearings] = useState(false);
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const nq = norm(q.trim());
    return PARTS.filter((p) =>
      (!nq || norm(`${p.num} ${p.name} ${p.function} ${p.location}`).includes(nq)) &&
      (!conf || p.confidence === conf) &&
      (!onlyBearings || p.bearing),
    );
  }, [q, conf, onlyBearings]);

  const hiddenCount = Object.values(parts).filter((p) => p.hidden).length;

  return (
    <aside className="panel left">
      <div className="panel-head">
        <h2>Componentes</h2>
        <button className="icon-btn sm mobile-only" onClick={() => set({ leftOpen: false })}>✕</button>
      </div>
      <input className="search" placeholder="Pesquisar peça, número, função…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="filters">
        {([0, 1, 2, 3] as const).map((c) => (
          <button key={c} className={`chip ${conf === c ? 'on' : ''}`} onClick={() => setConf(c)}>{c === 0 ? 'Todos' : `N${c}`}</button>
        ))}
        <button className={`chip ${onlyBearings ? 'on' : ''}`} onClick={() => setOnlyBearings(!onlyBearings)}>Rolamentos</button>
      </div>
      {hiddenCount > 0 && (
        <button className="btn sm full" onClick={showAll}>Exibir {hiddenCount} peça(s) oculta(s)</button>
      )}
      <div className="list-scroll">
        {GROUPS.map((g) => {
          const items = filtered.filter((p) => p.group === g.id);
          if (!items.length) return null;
          const isClosed = closed[g.id] && !q;
          return (
            <section key={g.id} className="group">
              <button className="group-head" onClick={() => setClosed({ ...closed, [g.id]: !closed[g.id] })} title={g.description}>
                <span>{isClosed ? '▸' : '▾'} {g.id} — {g.name}</span>
                <span className="muted">{items.length}</span>
              </button>
              {!isClosed && items.map((p) => {
                const st = parts[p.id];
                const status = installStatus(p.id, st);
                return (
                  <div key={p.id} className={`item ${selectedId === p.id ? 'sel' : ''} ${st.hidden ? 'dim' : ''}`} onClick={() => select(p.id)}>
                    <span className="dot" style={{ background: INSTALL_COLOR[status] }} title={INSTALL_LABEL[status]} />
                    <span className="num">{p.num}</span>
                    <span className="nm">{p.name}{p.bearing ? ' ◎' : ''}</span>
                    <ConfBadge c={p.confidence} />
                    <button
                      className="eye" title={st.hidden ? 'Exibir' : 'Ocultar'}
                      onClick={(e) => { e.stopPropagation(); toggleHidden(p.id); }}
                    >{st.hidden ? '◌' : '◉'}</button>
                  </div>
                );
              })}
            </section>
          );
        })}
        {filtered.length === 0 && <p className="muted pad">Nenhum componente encontrado.</p>}
      </div>
      <div className="legend">
        {(['nao-instalada', 'posicionando', 'alinhada', 'instalada', 'verificacao'] as const).map((k) => (
          <span key={k}><i style={{ background: INSTALL_COLOR[k] }} />{INSTALL_LABEL[k]}</span>
        ))}
      </div>
    </aside>
  );
}
