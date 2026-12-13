import { useState } from 'react';
import { PART_MAP } from '../../data/components/parts';
import { STEP_OF_PART, installPrerequisites, ASSEMBLY_STEPS } from '../../data/assembly-sequence/derive';
import { GROUPS } from '../../data/components/groups';
import { INSTALL_COLOR, INSTALL_LABEL, displayedPose, installStatus, partName, useReelStore } from '../../store/useReelStore';
import { CONF_HELP, CONSERVATION_LABEL } from '../../utils/confidence';
import { alignment, fmt, isAtHome } from '../../utils/pose';
import { ConfBadge } from './Common';
import { NudgePad } from '../controls/NudgePad';
import { usePhotoStore, allPhotos } from '../../services/photoStore';
import { PhotoCompare } from '../photo-record/PhotoCompare';
import type { ConservationState, PhotoMeta } from '../../types';
import { ProvenanceSection, StatusBadge } from './Provenance';
import { provenanceOf } from '../../data/components/provenance';

export function InfoPanel() {
  const id = useReelStore((s) => s.selectedId);
  const set = useReelStore((s) => s.set);
  return (
    <aside className="panel right">
      <div className="panel-head">
        <h2>Peça selecionada</h2>
        <button className="icon-btn sm mobile-only" onClick={() => set({ rightOpen: false })}>✕</button>
      </div>
      {id ? <PartInfo id={id} /> : <Empty />}
    </aside>
  );
}

function Empty() {
  return (
    <div className="pad muted">
      <p>Toque/clique em uma peça na cena 3D ou na lista de componentes.</p>
      <p className="small"><b>Mouse:</b> arraste = girar câmera · roda = zoom · botão direito = deslocar.<br />
        <b>Toque:</b> 1 dedo = girar · pinça = zoom · 2 dedos = deslocar.</p>
      <p className="small">Atalhos: Ctrl+Z desfazer · Ctrl+Y refazer · Esc desmarcar · M mover · R girar · H ocultar · F focar.</p>
    </div>
  );
}

function PartInfo({ id }: { id: string }) {
  const def = PART_MAP[id];
  const st = useReelStore((s) => s.parts[id]);
  const s = useReelStore();
  const userPhotos = usePhotoStore((p) => p.photos);
  const [cmp, setCmp] = useState<PhotoMeta | null>(null);
  const status = installStatus(id, st);
  const step = STEP_OF_PART[id];
  const asmStep = ASSEMBLY_STEPS.find((a) => a.parts.includes(id));
  const prereq = installPrerequisites(id);
  const a = alignment(def, st);
  const disp = displayedPose(s, id);
  const prov = provenanceOf(id);
  const photos = allPhotos(userPhotos).filter((p) => p.partId === id || def.refPhotos?.includes(p.id) || prov?.c200Photos?.includes(p.id));
  const group = GROUPS.find((g) => g.id === def.group)!;

  return (
    <div className="info-scroll">
      <div className="info-title">
        <span className="big-num">{def.num}</span>
        <div>
          <h3>{def.name}</h3>
          <span className="muted small">Grupo {group.id} — {group.name}</span>
        </div>
      </div>
      <div className="row wrap gap-s">
        <ConfBadge c={def.confidence} long />
        {prov && <StatusBadge s={prov.status} />}
        <span className="status-pill" style={{ borderColor: INSTALL_COLOR[status], color: INSTALL_COLOR[status] }}>{INSTALL_LABEL[status]}</span>
        {!isAtHome(def, st) && st.installed && <span className="status-pill warn">Deslocada</span>}
      </div>
      {def.confidence === 3 && <div className="warn-box">REPRESENTAÇÃO PROVISÓRIA — geometria e posição precisam ser confirmadas. Não use como referência de montagem.</div>}
      <p className="small muted" title={CONF_HELP[def.confidence]}><b>Evidência:</b> {def.evidence}</p>

      <h4>Manipulação</h4>
      <div className="seg">
        {(['translate', 'rotate', 'none'] as const).map((m) => (
          <button key={m} className={s.transformMode === m ? 'on' : ''} onClick={() => s.set({ transformMode: m })}>
            {m === 'translate' ? '✥ Mover' : m === 'rotate' ? '⟳ Girar' : 'Gizmo off'}
          </button>
        ))}
      </div>
      <NudgePad id={id} />
      <div className="btn-grid">
        <button className="btn" onClick={() => s.camera('foco')}>Aproximar câmera</button>
        <button className="btn" onClick={() => s.toggleHidden(id)}>{st.hidden ? 'Exibir' : 'Ocultar'}</button>
        <button className="btn" onClick={() => s.restorePart(id)}>Restaurar posição</button>
        <button className="btn" onClick={() => s.demoPart(id)} disabled={!st.installed}>Demonstrar separação</button>
        <button className={`btn ${s.isolateId === id ? 'primary' : ''}`} onClick={() => s.set({ isolateId: s.isolateId === id ? null : id })}>
          {s.isolateId === id ? 'Sair do encaixe' : 'Visualizar encaixe'}
        </button>
        <button className={`btn ${s.showTarget ? 'primary' : ''}`} onClick={() => s.set({ showTarget: !s.showTarget })}>Fantasma da posição original</button>
      </div>

      <h4>Procedência (Caster 200 → 400)</h4>
      <ProvenanceSection id={id} />

      <h4>Função</h4>
      <p>{def.function}</p>
      <h4>Localização</h4>
      <p>{def.location}</p>
      <h4>Componentes relacionados</h4>
      <div className="chips">
        {def.related.map((r) => <button key={r} className="chip" onClick={() => s.select(r)}>{PART_MAP[r]?.num} {partName(r)}</button>)}
      </div>

      <h4>Sequência</h4>
      {step ? (
        <ul className="small plain">
          <li>Desmontagem: <b>{step.id}</b> — {step.title} {step.virtual && <em className="virtual">virtual</em>}</li>
          {step.blockedBy.length > 0 && <li>Retirar antes: {step.blockedBy.map(partName).join(', ')}</li>}
          {asmStep && <li>Montagem: <b>{asmStep.id}</b></li>}
          {prereq.length > 0 && <li>Para instalar, antes instale: {prereq.map(partName).join(', ')}</li>}
          {st.removedAtStep && <li>Retirada na etapa: <b>{st.removedAtStep}</b></li>}
        </ul>
      ) : <p className="small muted">Peça estrutural — permanece fixa nas sequências desta versão.</p>}

      <h4>Posição e orientação</h4>
      <table className="pose small">
        <tbody>
          <tr><td>Original</td><td>{def.home.position.map((v) => fmt(v)).join(' · ')}</td></tr>
          <tr><td>Atual</td><td>{disp.position.map((v) => fmt(v)).join(' · ')}</td></tr>
          <tr><td>Desvio</td><td>{fmt(a.dist)} un · {a.angleDeg.toFixed(1)}°{a.inverted ? ' · INVERTIDA' : ''}</td></tr>
        </tbody>
      </table>
      <p className="tiny muted">Unidades da cena são ilustrativas (≈ cm), não medidas da peça real.</p>

      <h4>Estado de conservação</h4>
      <select value={st.conservation} onChange={(e) => s.setConservation(id, e.target.value as ConservationState)}>
        {Object.entries(CONSERVATION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <textarea placeholder="Observações desta peça (desgaste, sentido de montagem, medidas tomadas…)" value={st.notes} onChange={(e) => s.setNotes(id, e.target.value)} />

      <h4>Fotografias vinculadas ({photos.length})</h4>
      <div className="thumbs">
        {photos.map((p) => (
          <button key={p.id} className="thumb" onClick={() => setCmp(p)} title={p.name}>
            <img src={p.url} alt={p.name} loading="lazy" />
            {p.builtin && <span>ref</span>}
            {p.model === '200' && <span className="c200">C200</span>}
          </button>
        ))}
        {photos.length === 0 && <p className="small muted">Nenhuma. Adicione no Registro Fotográfico.</p>}
      </div>
      {cmp && <PhotoCompare photo={cmp} partId={id} onClose={() => setCmp(null)} />}
    </div>
  );
}
