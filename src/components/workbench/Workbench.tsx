import { useMemo, useState } from 'react';
import { PARTS, PART_MAP } from '../../data/components/parts';
import { GROUPS } from '../../data/components/groups';
import { DISASSEMBLY_STEPS } from '../../data/disassembly-sequence/steps';
import { partName, useReelStore } from '../../store/useReelStore';
import { CONSERVATION_LABEL } from '../../utils/confidence';
import { fmt, homeQuat } from '../../utils/pose';
import { ConfBadge } from '../interface/Common';
import { PartPreview } from './PartPreview';
import { allPhotos, usePhotoStore } from '../../services/photoStore';
import { PhotoCompare } from '../photo-record/PhotoCompare';
import type { ConservationState, GroupId, PhotoMeta } from '../../types';
import * as THREE from 'three';

/** BANCADA DE COMPONENTES: peças retiradas, organizadas por grupo, com manipulação 3D individual. */
export function Workbench() {
  const parts = useReelStore((s) => s.parts);
  const benchId = useReelStore((s) => s.benchPartId);
  const set = useReelStore((s) => s.set);
  const setConservation = useReelStore((s) => s.setConservation);
  const setNotes = useReelStore((s) => s.setNotes);
  const userPhotos = usePhotoStore((s) => s.photos);
  const [showAll, setShowAll] = useState(false);
  const [group, setGroup] = useState<'' | GroupId>('');
  const [cmp, setCmp] = useState<PhotoMeta | null>(null);

  const list = useMemo(
    () => PARTS.filter((p) => (showAll ? !p.structural : !parts[p.id].installed) && (!group || p.group === group)),
    [parts, showAll, group],
  );
  const current = benchId && list.find((p) => p.id === benchId) ? PART_MAP[benchId] : list[0];
  const removedCount = PARTS.filter((p) => !parts[p.id].installed).length;

  return (
    <div className="fullview bench">
      <div className="bench-list">
        <div className="panel-head">
          <h2>Bancada de componentes</h2>
          <span className="muted small">{removedCount} retirada(s)</span>
        </div>
        <div className="filters">
          <button className={`chip ${!showAll ? 'on' : ''}`} onClick={() => setShowAll(false)}>Retiradas</button>
          <button className={`chip ${showAll ? 'on' : ''}`} onClick={() => setShowAll(true)}>Todas (catálogo)</button>
          <select value={group} onChange={(e) => setGroup(e.target.value as GroupId | '')}>
            <option value="">Todos os grupos</option>
            {GROUPS.map((g) => <option key={g.id} value={g.id}>{g.id} — {g.name}</option>)}
          </select>
        </div>
        {list.length === 0 && (
          <div className="pad muted">
            <p>Nenhuma peça retirada ainda.</p>
            <p className="small">Retire peças no Modo Desmontagem ou veja o catálogo completo em "Todas".</p>
          </div>
        )}
        <div className="bench-scroll">
          {GROUPS.map((g) => {
            const items = list.filter((p) => p.group === g.id);
            if (!items.length) return null;
            return (
              <section key={g.id}>
                <h4 className="bench-group">{g.id} — {g.name}</h4>
                <div className="cards">
                  {items.map((p) => {
                    const ph = allPhotos(userPhotos).find((x) => x.partId === p.id || p.refPhotos?.includes(x.id));
                    const st = parts[p.id];
                    return (
                      <button key={p.id} className={`card ${current?.id === p.id ? 'sel' : ''}`} onClick={() => set({ benchPartId: p.id })}>
                        <div className="card-img">{ph ? <img src={ph.url} alt="" loading="lazy" /> : <span>{p.num}</span>}</div>
                        <div className="card-body">
                          <b>#{p.num}</b> <ConfBadge c={p.confidence} />
                          <div className="nm">{p.name}</div>
                          <div className="tiny muted">{st.removedAtStep ? `Retirada em ${st.removedAtStep}` : st.installed ? 'Instalada' : '—'} · {CONSERVATION_LABEL[st.conservation]}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {current && (
        <div className="bench-detail">
          <PartPreview def={current} />
          <div className="bench-info">
            <h3>#{current.num} — {current.name}</h3>
            <ConfBadge c={current.confidence} long />
            {current.confidence === 3 && <div className="warn-box">REPRESENTAÇÃO PROVISÓRIA — nome e geometria não confirmados.</div>}
            <dl className="meta">
              <dt>Localização original</dt><dd>{current.location}</dd>
              <dt>Função</dt><dd>{current.function}</dd>
              <dt>Etapa de retirada</dt>
              <dd>{(() => {
                const st = DISASSEMBLY_STEPS.find((s) => s.parts.includes(current.id));
                return st ? `${st.id} — ${st.title}${st.virtual ? ' (virtual)' : ''}` : 'Estrutural (não retirada nesta versão)';
              })()}{parts[current.id].removedAtStep ? ` · registrada: ${parts[current.id].removedAtStep}` : ''}</dd>
              <dt>Posição original</dt><dd>{current.home.position.map((v) => fmt(v)).join(' · ')} (unid. ilustrativas)</dd>
              <dt>Orientação original</dt><dd>{(() => {
                const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion(...homeQuat(current)));
                return [e.x, e.y, e.z].map((r) => `${Math.round((r * 180) / Math.PI)}°`).join(' · ');
              })()} (eixo do carretel = X)</dd>
              <dt>Relacionados</dt><dd>{current.related.map(partName).join(', ')}</dd>
              <dt>Evidência</dt><dd className="small">{current.evidence}</dd>
            </dl>
            <label className="small">Estado de conservação</label>
            <select value={parts[current.id].conservation} onChange={(e) => setConservation(current.id, e.target.value as ConservationState)}>
              {Object.entries(CONSERVATION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <textarea placeholder="Observações (desgaste, medidas, sentido…)" value={parts[current.id].notes} onChange={(e) => setNotes(current.id, e.target.value)} />
            <h4>Fotografias</h4>
            <div className="thumbs">
              {allPhotos(userPhotos).filter((x) => x.partId === current.id || current.refPhotos?.includes(x.id)).map((p) => (
                <button key={p.id} className="thumb" onClick={() => setCmp(p)}><img src={p.url} alt={p.name} />{p.builtin && <span>ref</span>}{p.model === '200' && <span className="c200">C200</span>}</button>
              ))}
            </div>
            <div className="row gap-s wrap">
              <button className="btn" onClick={() => { useReelStore.getState().select(current.id); useReelStore.getState().setMode('livre'); }}>Ver na carretilha</button>
              <button className="btn" onClick={() => useReelStore.getState().setMode('registro')}>Adicionar foto</button>
            </div>
          </div>
        </div>
      )}
      {cmp && current && <PhotoCompare photo={cmp} partId={current.id} onClose={() => setCmp(null)} />}
    </div>
  );
}
