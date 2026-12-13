import { PART_MAP } from '../../data/components/parts';
import type { PhotoMeta } from '../../types';
import { Modal, ConfBadge } from '../interface/Common';
import { PartPreview } from '../workbench/PartPreview';
import { DISASSEMBLY_STEPS } from '../../data/disassembly-sequence/steps';

/** FOTOGRAFIA REAL × MODELO 3D, lado a lado. A foto é exibida sem alteração (apenas redimensionada na tela). */
export function PhotoCompare({ photo, partId, onClose }: { photo: PhotoMeta; partId?: string; onClose: () => void }) {
  const def = PART_MAP[partId || photo.partId];
  const step = DISASSEMBLY_STEPS.find((s) => s.id === photo.stepId);
  return (
    <Modal title={`Fotografia real × Modelo 3D — ${photo.name}`} onClose={onClose} wide>
      <div className="compare">
        <figure>
          <a href={photo.url} target="_blank" rel="noreferrer"><img src={photo.url} alt={photo.name} /></a>
          <figcaption>
            {photo.model === '200' && <div className="warn-box">CASTER 200 — referência de arquitetura de terceiros. NÃO é a sua unidade 400.</div>}
            {photo.builtin ? 'Referência do projeto' : 'Registro do usuário'} · {step ? `${step.id} — ${step.title}` : 'sem etapa'}
            {photo.notes && <><br />{photo.notes}</>}
          </figcaption>
        </figure>
        <div>
          {def ? (
            <>
              <PartPreview def={def} className="tall" />
              <p><strong>{def.num} — {def.name}</strong> <ConfBadge c={def.confidence} long /></p>
              <p className="muted small">{def.evidence}</p>
            </>
          ) : (
            <p className="muted">Fotografia não vinculada a um componente. Vincule-a no Registro Fotográfico.</p>
          )}
        </div>
      </div>
      <dl className="meta">
        <dt>Posição original</dt><dd>{photo.position || '—'}</dd>
        <dt>Orientação</dt><dd>{photo.orientation || '—'}</dd>
        <dt>Peças próximas</dt><dd>{photo.nearby || '—'}</dd>
      </dl>
    </Modal>
  );
}
