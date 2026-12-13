import { PARTS } from '../../data/components/parts';
import { useReelStore } from '../../store/useReelStore';
import { isAtHome } from '../../utils/pose';

/** Painel inferior do modo exploração: comparação montagem original × atual. */
export function ExplorePanel() {
  const s = useReelStore();
  const removed = PARTS.filter((p) => !s.parts[p.id].installed);
  const displaced = PARTS.filter((p) => s.parts[p.id].installed && !isAtHome(p, s.parts[p.id]));
  const hidden = PARTS.filter((p) => s.parts[p.id].hidden);
  const check = PARTS.filter((p) => s.parts[p.id].needsCheck);
  const n = (p: (typeof PARTS)[number]) => <button key={p.id} className="chip" onClick={() => s.select(p.id)}>{p.num} {p.name}</button>;
  return (
    <div className="steps-panel explore">
      <div className="row gap wrap between">
        <div>
          <strong>Exploração livre</strong>
          <span className="muted small"> · selecione, arraste e gire qualquer peça. Comparação com a montagem original:</span>
        </div>
        <div className="row gap-s wrap">
          <button className={`btn sm ${s.compareOriginal ? 'primary' : ''}`} onClick={() => s.set({ compareOriginal: !s.compareOriginal })}>Fantasma do original</button>
          <button className="btn sm" onClick={() => s.set({ explode: s.explode > 0 ? 0 : 1 })}>{s.explode > 0 ? 'Recolher vista explodida' : 'Vista explodida'}</button>
          <button className="btn sm" onClick={s.restoreAll}>Voltar à configuração montada</button>
        </div>
      </div>
      <div className="cmp-grid small">
        <div><b>Deslocadas ({displaced.length})</b><div className="chips">{displaced.map(n)}</div></div>
        <div><b>Retiradas ({removed.length})</b><div className="chips">{removed.map(n)}</div></div>
        <div><b>Ocultas ({hidden.length})</b><div className="chips">{hidden.map(n)}</div></div>
        <div><b>Verificação necessária ({check.length})</b><div className="chips">{check.map(n)}</div></div>
      </div>
    </div>
  );
}
