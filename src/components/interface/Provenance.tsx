import { PARTS } from '../../data/components/parts';
import { PROVENANCE, STATUS_COLOR, STATUS_LABEL, UNIDENTIFIED_C200, provenanceOf } from '../../data/components/provenance';
import { SOURCES } from '../../data/references/sources';
import { useReelStore } from '../../store/useReelStore';
import type { C400Status } from '../../types';
import { Modal } from './Common';

export function StatusBadge({ s, long }: { s: C400Status; long?: boolean }) {
  return (
    <span className="status-pill" style={{ borderColor: STATUS_COLOR[s], color: STATUS_COLOR[s] }} title={STATUS_LABEL[s]}>
      {long ? STATUS_LABEL[s] : `Classe ${s}`}
    </span>
  );
}

/** Seção "Procedência" do painel da peça: separa as quatro origens da informação. */
export function ProvenanceSection({ id }: { id: string }) {
  const p = provenanceOf(id);
  if (!p) return <p className="small muted">Sem registro de procedência.</p>;
  const rows: [string, string, string][] = [
    ['c200', 'Observado na Caster 200 (fotos de terceiros)', p.c200],
    ['c400', 'Confirmado na sua 400', p.c400],
    ['docs', 'Documentação / fichas técnicas', p.docs],
    ['inf', 'Inferência de engenharia', p.inference],
  ];
  return (
    <div className="prov">
      <StatusBadge s={p.status} long />
      <dl>
        {rows.map(([k, label, text]) => (
          <div key={k} className={`prov-row prov-${k}`}>
            <dt>{label}</dt>
            <dd>{text || <span className="muted">— nada —</span>}</dd>
          </div>
        ))}
        <div className="prov-row"><dt>Diferença 200 × 400</dt><dd>{p.diff}</dd></div>
        <div className="prov-row"><dt>Alteração no modelo 3D</dt><dd>{p.change}</dd></div>
      </dl>
      {p.sources.length > 0 && (
        <ul className="small plain sources">
          {p.sources.map((sid) => {
            const src = SOURCES[sid];
            if (!src) return null;
            return <li key={sid}>{src.url ? <a href={src.url} target="_blank" rel="noreferrer">{src.label}</a> : src.label}</li>;
          })}
        </ul>
      )}
    </div>
  );
}

/** Tabela completa da auditoria Caster 200 → 400. */
export function AuditModal({ onClose }: { onClose: () => void }) {
  const select = useReelStore((s) => s.select);
  const counts = { A: 0, B: 0, C: 0, D: 0 } as Record<C400Status, number>;
  const rows = PARTS.map((d) => ({ d, p: provenanceOf(d.id)! })).filter((r) => r.p);
  rows.forEach((r) => counts[r.p.status]++);
  return (
    <Modal title="Auditoria Caster 200 3BI → Caster 400 3BI" onClose={onClose} wide>
      <p className="small">A Caster 200 (vídeo de terceiros) foi usada <b>apenas como referência de arquitetura</b>. Nenhuma peça da 200 foi ampliada para virar 400. Sua unidade tem a barra <b>"CA400 3BiL"</b> — versão L (manivela à esquerda).</p>
      <div className="row wrap gap-s">
        {(Object.keys(counts) as C400Status[]).map((k) => <span key={k}><StatusBadge s={k} long />: {counts[k]}</span>)}
      </div>
      <div className="audit-wrap">
        <table className="audit small">
          <thead><tr><th>#</th><th>Peça</th><th>Classe</th><th>Conf.</th><th>Diferença</th><th>Alteração 3D</th></tr></thead>
          <tbody>
            {rows.map(({ d, p }) => (
              <tr key={d.id} onClick={() => { select(d.id); onClose(); }}>
                <td>{d.num}</td><td>{d.name}</td>
                <td><b style={{ color: STATUS_COLOR[p.status] }}>{p.status}</b></td>
                <td>N{d.confidence}</td><td>{p.diff}</td><td>{p.change}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h4>Itens da C200 não identificados (não modelados)</h4>
      <ul className="small">
        {UNIDENTIFIED_C200.map((u) => <li key={u.item}><b>{u.item}</b> ({u.photos.join(', ')}) — {u.note}</li>)}
      </ul>
      <p className="tiny muted">{Object.keys(PROVENANCE).length} registros. Clique numa linha para selecionar a peça.</p>
    </Modal>
  );
}
