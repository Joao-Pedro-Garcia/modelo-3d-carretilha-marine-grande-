import { useEffect } from 'react';
import { ASSEMBLY_STEPS } from '../../data/assembly-sequence/derive';
import { PART_MAP, PARTS } from '../../data/components/parts';
import { INSTALL_COLOR, INSTALL_LABEL, installStatus, partName, useReelStore } from '../../store/useReelStore';
import { alignment, NEAR_DIST, SNAP_ANGLE, SNAP_DIST } from '../../utils/pose';
import { ConfBadge } from '../interface/Common';
import { usePhotoStore } from '../../services/photoStore';

export function AssemblyPanel() {
  const s = useReelStore();
  const photos = usePhotoStore((p) => p.photos);
  const removable = PARTS.filter((p) => !p.structural);
  const installed = removable.filter((p) => s.parts[p.id].installed).length;
  const idx = s.asmIdx;
  const step = ASSEMBLY_STEPS[idx];

  useEffect(() => {
    const first = step.parts.find((p) => !useReelStore.getState().parts[p].installed) ?? step.parts[0];
    useReelStore.getState().select(first);
  }, [step.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (installed === removable.length) {
    return (
      <div className="steps-panel">
        <div className="steps-title center">
          <span className="muted small">MODO MONTAGEM</span>
          <strong>Todas as peças estão instaladas.</strong>
          <p className="small">Para treinar a montagem, separe as peças (estado desmontado virtual) ou faça antes a desmontagem no Modo Desmontagem.
            {removable.some((p) => s.parts[p.id].needsCheck) && ' Há peças marcadas como "Verificação necessária".'}</p>
          <div className="row gap center">
            <button className="btn primary" onClick={s.separateAll}>Separar todas as peças</button>
            <button className="btn" onClick={() => s.setMode('desmontagem')}>Ir para o Modo Desmontagem</button>
          </div>
        </div>
      </div>
    );
  }

  const go = (i: number) => { s.cancelAnim(); s.set({ asmIdx: Math.max(0, Math.min(ASSEMBLY_STEPS.length - 1, i)), isolateId: null }); };
  const stepDone = (i: number) => ASSEMBLY_STEPS[i].parts.every((p) => s.parts[p].installed);
  const stepPhotos = photos.filter((p) => p.stepId === step.sourceId || step.parts.includes(p.partId));

  return (
    <div className="steps-panel">
      <div className="steps-head">
        <button className="btn" onClick={() => go(idx - 1)} disabled={idx === 0}>◀ Anterior</button>
        <div className="steps-title">
          <span className="muted small">MODO MONTAGEM · Etapa {idx + 1} de {ASSEMBLY_STEPS.length} (inversa de {step.sourceId})</span>
          <strong>{step.id} — {step.title}</strong>
          <span className="row gap-s wrap">
            <ConfBadge c={step.confidence} long />
            {step.virtual && <span className="virtual">DEMONSTRAÇÃO VIRTUAL</span>}
            {stepDone(idx) && <span className="st-done">✔ Concluída</span>}
          </span>
        </div>
        <button className="btn" onClick={() => go(idx + 1)} disabled={idx === ASSEMBLY_STEPS.length - 1}>Próximo ▶</button>
      </div>
      <div className="progress"><div style={{ width: `${(installed / removable.length) * 100}%` }} /><span>Montagem: {installed}/{removable.length} peças instaladas</span></div>

      <div className="steps-body">
        <div className="col wide">
          <h4>Peças desta etapa</h4>
          {step.parts.map((id) => {
            const d = PART_MAP[id];
            const st = s.parts[id];
            const status = installStatus(id, st);
            const a = alignment(d, st);
            const can = s.canInstall(id);
            const aligned = !a.inverted && a.dist <= SNAP_DIST && a.angleDeg <= SNAP_ANGLE;
            return (
              <div key={id} className={`asm-part ${s.selectedId === id ? 'sel' : ''}`} onClick={() => s.select(id)}>
                <div className="row gap-s wrap">
                  <b>{d.num}</b> {d.name} <ConfBadge c={d.confidence} />
                  <span className="status-pill" style={{ borderColor: INSTALL_COLOR[status], color: INSTALL_COLOR[status] }}>{INSTALL_LABEL[status]}</span>
                </div>
                {!st.installed && (
                  <>
                    <div className="align-meter small">
                      <span>Distância: <b className={a.dist <= SNAP_DIST ? 'ok' : a.dist < NEAR_DIST ? 'mid' : ''}>{a.dist.toFixed(2)}</b> / {SNAP_DIST}</span>
                      <span>Ângulo: <b className={a.angleDeg <= SNAP_ANGLE ? 'ok' : 'mid'}>{a.angleDeg.toFixed(0)}°</b> / {SNAP_ANGLE}°</span>
                      {a.inverted && <span className="bad">INVERTIDA — gire 180°</span>}
                    </div>
                    {!can.ok && (
                      <div className="small bad">
                        {can.missing.length > 0 && <>Ordem: instale antes {can.missing.map(partName).join(', ')}. </>}
                        {can.obstruct.length > 0 && <>Obstruída por: {can.obstruct.map(partName).join(', ')}.</>}
                      </div>
                    )}
                    <div className="row gap-s wrap">
                      <button className="btn sm" onClick={(e) => { e.stopPropagation(); s.select(id); s.camera('foco'); }}>Focar</button>
                      <button className="btn sm" onClick={(e) => { e.stopPropagation(); s.select(id); s.approach(id); }}>Aproximar do encaixe</button>
                      <button className={`btn sm ${aligned && can.ok ? 'primary' : ''}`} onClick={(e) => { e.stopPropagation(); s.installPart(id); }}>
                        Confirmar instalação
                      </button>
                    </div>
                  </>
                )}
                {st.installed && st.needsCheck && <div className="small" style={{ color: INSTALL_COLOR.verificacao }}>Instalada sobre representação provisória/virtual — confirme na peça real.</div>}
              </div>
            );
          })}
        </div>
        <div className="col">
          <h4>Como encaixar</h4>
          <p className="small">{step.instructions}</p>
          <p className="small muted">Arraste a peça (gizmo ✥) ou use os botões de ajuste fino no painel da peça. O fantasma azul mostra a posição e orientação corretas. A instalação só é aceita quando a peça estiver alinhada — nada encaixa sozinho.</p>
          <label className="row gap-s small"><input type="checkbox" checked={s.showTarget} onChange={() => s.set({ showTarget: !s.showTarget })} /> Mostrar orientação correta (fantasma)</label>
          {step.requires.length > 0 && (
            <>
              <h4>Requisitos</h4>
              <ul className="plain small">
                {step.requires.map((r) => <li key={r} className={s.parts[r].installed ? 'ok' : 'bad'}>{s.parts[r].installed ? '✓' : '✗'} {partName(r)} instalada</li>)}
              </ul>
            </>
          )}
          {stepPhotos.length > 0 && (
            <>
              <h4>Fotos da desmontagem</h4>
              <div className="thumbs">{stepPhotos.map((p) => <a key={p.id} className="thumb" href={p.url} target="_blank" rel="noreferrer"><img src={p.url} alt={p.name} /></a>)}</div>
            </>
          )}
        </div>
      </div>
      <div className="step-strip">
        {ASSEMBLY_STEPS.map((st, i) => (
          <button key={st.id} className={`sstep ${stepDone(i) ? 'done' : 'available'} ${i === idx ? 'cur' : ''} ${st.virtual ? 'virt' : ''}`} onClick={() => go(i)} title={`${st.id} — ${st.title}`}>{st.id.slice(1)}</button>
        ))}
        <button className="btn sm" onClick={s.separateAll} title="Recomeçar a montagem do zero">Separar todas</button>
      </div>
    </div>
  );
}
