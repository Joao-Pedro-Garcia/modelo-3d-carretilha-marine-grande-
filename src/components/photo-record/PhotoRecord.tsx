import { useMemo, useRef, useState } from 'react';
import { PARTS, PART_MAP } from '../../data/components/parts';
import { DISASSEMBLY_STEPS } from '../../data/disassembly-sequence/steps';
import { REFERENCE_PHOTOS } from '../../data/references/photos';
import { usePhotoStore } from '../../services/photoStore';
import { useReelStore } from '../../store/useReelStore';
import type { PhotoMeta } from '../../types';
import { PhotoCompare } from './PhotoCompare';

const EMPTY = { stepId: '', partId: '', position: '', orientation: '', nearby: '', notes: '' };

/** REGISTRO FOTOGRÁFICO da desmontagem real. Fotos guardadas sem alteração (IndexedDB). */
export function PhotoRecord() {
  const { photos, add, update, remove, error } = usePhotoStore();
  const selectedId = useReelStore((s) => s.selectedId);
  const disIdx = useReelStore((s) => s.disIdx);
  const toast = useReelStore((s) => s.toast);
  const [form, setForm] = useState({ ...EMPTY, partId: selectedId ?? '', stepId: DISASSEMBLY_STEPS[disIdx]?.id ?? '' });
  const [filterStep, setFilterStep] = useState('');
  const [filterPart, setFilterPart] = useState('');
  const [edit, setEdit] = useState<PhotoMeta | null>(null);
  const [cmp, setCmp] = useState<PhotoMeta | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);

  const shown = useMemo(
    () => [...REFERENCE_PHOTOS, ...photos].filter((p) => (!filterStep || p.stepId === filterStep) && (!filterPart || p.partId === filterPart || PART_MAP[filterPart]?.refPhotos?.includes(p.id))),
    [photos, filterStep, filterPart],
  );

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      await add([...files], form);
      toast(`${files.length} foto(s) registrada(s).`, 'ok');
      useReelStore.setState((s) => ({ log: [...s.log, { t: Date.now(), text: `Registrou ${files.length} foto(s) ${form.stepId ? 'na etapa ' + form.stepId : ''} ${form.partId ? '— ' + PART_MAP[form.partId]?.name : ''}` }] }));
    } catch (e) {
      toast('Falha ao salvar foto: ' + String(e), 'error');
    }
    setBusy(false);
  };

  return (
    <div className="fullview photos">
      <div className="photo-form">
        <h2>Registro fotográfico</h2>
        {error && <div className="warn-box">{error}</div>}
        <p className="small muted">As fotos ficam salvas neste navegador (IndexedDB) no arquivo original, sem recompressão. Use "Exportar projeto" para backup.</p>
        <Fields value={form} onChange={setForm} />
        <div className="row gap-s wrap">
          <button className="btn primary" disabled={busy} onClick={() => camRef.current?.click()}>📷 Fotografar</button>
          <button className="btn" disabled={busy} onClick={() => fileRef.current?.click()}>Escolher arquivos…</button>
        </div>
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
      </div>

      <div className="photo-gallery">
        <div className="filters">
          <select value={filterStep} onChange={(e) => setFilterStep(e.target.value)}>
            <option value="">Todas as etapas</option>
            {DISASSEMBLY_STEPS.map((s) => <option key={s.id} value={s.id}>{s.id} — {s.title}</option>)}
          </select>
          <select value={filterPart} onChange={(e) => setFilterPart(e.target.value)}>
            <option value="">Todos os componentes</option>
            {PARTS.map((p) => <option key={p.id} value={p.id}>{p.num} — {p.name}</option>)}
          </select>
          <span className="muted small">{shown.length} foto(s)</span>
        </div>
        <div className="gallery">
          {shown.map((p) => (
            <div key={p.id} className="gcard">
              <button className="gimg" onClick={() => setCmp(p)} title="Comparar com o modelo 3D"><img src={p.url} alt={p.name} loading="lazy" /></button>
              <div className="gbody small">
                <b>{p.name}</b> {p.builtin && <span className="chip">referência</span>}{p.model === '200' && <span className="chip c200-chip" title="Caster 200 (vídeo de terceiros) — referência de arquitetura, NÃO é a unidade 400">C200 — não é a sua 400</span>}
                <div className="muted">{p.stepId || 'sem etapa'} · {p.partId ? PART_MAP[p.partId]?.name : 'sem componente'}</div>
                {p.notes && <div className="clip2">{p.notes}</div>}
                <div className="row gap-s">
                  <button className="btn sm" onClick={() => setCmp(p)}>Foto × 3D</button>
                  {!p.builtin && <button className="btn sm" onClick={() => setEdit(p)}>Editar</button>}
                  {!p.builtin && <button className="btn sm danger" onClick={() => confirm('Excluir esta fotografia?') && remove(p.id)}>Excluir</button>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {edit && (
        <div className="modal-back" onClick={() => setEdit(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head"><h3>Editar vínculos — {edit.name}</h3><button className="icon-btn" onClick={() => setEdit(null)}>✕</button></div>
            <div className="modal-body">
              <img className="edit-img" src={edit.url} alt="" />
              <Fields value={edit} onChange={(v) => setEdit({ ...edit, ...v })} />
              <button className="btn primary" onClick={async () => { await update(edit); setEdit(null); toast('Vínculos atualizados.', 'ok'); }}>Salvar</button>
            </div>
          </div>
        </div>
      )}
      {cmp && <PhotoCompare photo={cmp} onClose={() => setCmp(null)} />}
    </div>
  );
}

type F = typeof EMPTY;
function Fields({ value, onChange }: { value: F; onChange: (v: F) => void }) {
  const up = (k: keyof F) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="fields">
      <label>Etapa da desmontagem
        <select value={value.stepId} onChange={up('stepId')}>
          <option value="">—</option>
          {DISASSEMBLY_STEPS.map((s) => <option key={s.id} value={s.id}>{s.id} — {s.title}</option>)}
        </select>
      </label>
      <label>Componente
        <select value={value.partId} onChange={up('partId')}>
          <option value="">—</option>
          {PARTS.map((p) => <option key={p.id} value={p.id}>{p.num} — {p.name}</option>)}
        </select>
      </label>
      <label>Posição original<input value={value.position} onChange={up('position')} placeholder="Ex.: sob a estrela, face voltada para fora" /></label>
      <label>Orientação<input value={value.orientation} onChange={up('orientation')} placeholder="Ex.: lado chanfrado para dentro" /></label>
      <label>Peças próximas<input value={value.nearby} onChange={up('nearby')} placeholder="Ex.: arruela mola, disco de fricção" /></label>
      <label>Observações<textarea value={value.notes} onChange={up('notes')} /></label>
    </div>
  );
}
