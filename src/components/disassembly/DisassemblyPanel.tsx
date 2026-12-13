import { useEffect } from 'react';
import { DISASSEMBLY_STEPS } from '../../data/disassembly-sequence/steps';
import { PART_MAP } from '../../data/components/parts';
import { partName, useReelStore } from '../../store/useReelStore';
import { ConfBadge } from '../interface/Common';

type StepStatus = 'done' | 'available' | 'blocked';

export function DisassemblyPanel() {
  const s = useReelStore();
  const idx = s.disIdx;
  const step = DISASSEMBLY_STEPS[idx];
  const statusOf = (i: number): StepStatus => {
    const st = DISASSEMBLY_STEPS[i];
    if (st.parts.every((p) => !s.parts[p].installed)) return 'done';
    return st.blockedBy.some((b) => s.parts[b].installed) ? 'blocked' : 'available';
  };
  const status = statusOf(idx);
  const done = DISASSEMBLY_STEPS.filter((_, i) => statusOf(i) === 'done').length;
  const anim = s.anim && s.anim.kind === 'remove' && s.anim.stepId === step.id ? s.anim : null;

  // destaca a peça da etapa ao navegar
  useEffect(() => {
    useReelStore.getState().select(step.parts[0]);
  }, [step.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (i: number) => {
    s.cancelAnim();
    s.set({ disIdx: Math.max(0, Math.min(DISASSEMBLY_STEPS.length - 1, i)), isolateId: null });
  };

  return (
    <div className="steps-panel">
      <div className="steps-head">
        <button className="btn" onClick={() => go(idx - 1)} disabled={idx === 0}>◀ Voltar etapa</button>
        <div className="steps-title">
          <span className="muted small">MODO DESMONTAGEM · Etapa {idx + 1} de {DISASSEMBLY_STEPS.length}</span>
          <strong>{step.id} — {step.title}</strong>
          <span className="row gap-s wrap">
            <ConfBadge c={step.confidence} long />
            {step.virtual && <span className="virtual">DEMONSTRAÇÃO VIRTUAL</span>}
            <span className={`st-${status}`}>{status === 'done' ? '✔ Concluída' : status === 'blocked' ? '⛔ Bloqueada' : '● Disponível'}</span>
          </span>
        </div>
        <button className="btn" onClick={() => go(idx + 1)} disabled={idx === DISASSEMBLY_STEPS.length - 1}>Avançar etapa ▶</button>
      </div>

      <div className="progress"><div style={{ width: `${(done / DISASSEMBLY_STEPS.length) * 100}%` }} /><span>Estado da desmontagem: {done}/{DISASSEMBLY_STEPS.length} etapas concluídas</span></div>

      <div className="steps-body">
        <div className="col">
          <h4>Peça(s) da etapa</h4>
          {step.parts.map((p) => {
            const d = PART_MAP[p];
            return (
              <div key={p} className={`step-part ${s.selectedId === p ? 'sel' : ''}`} onClick={() => s.select(p)}>
                <div className="hdr"><b>{d.num}</b> {d.name} <ConfBadge c={d.confidence} /></div>
                <div className="small muted">📍 {d.location}</div>
                <div className="small">⚙ {d.function}</div>
              </div>
            );
          })}
        </div>
        <div className="col">
          <h4>Instruções</h4>
          <p className="small">{step.instructions}</p>
          <h4>Encaixe</h4>
          <p className="small">{step.fitNotes}</p>
          <p className="tiny muted">Torques, medidas e lubrificação não são informados: não há documentação confirmada.</p>
        </div>
        <div className="col">
          <h4>Dependências</h4>
          {step.blockedBy.length === 0 && <p className="small muted">Nenhuma — acessível com a carretilha montada.</p>}
          <ul className="plain small">
            {step.blockedBy.map((b) => (
              <li key={b} className={s.parts[b].installed ? 'bad' : 'ok'} onClick={() => s.select(b)}>
                {s.parts[b].installed ? '✗' : '✓'} {partName(b)}
              </li>
            ))}
          </ul>
          <h4>Relacionadas</h4>
          <div className="chips">
            {[...new Set(step.parts.flatMap((p) => PART_MAP[p].related))].filter((r) => !step.parts.includes(r)).slice(0, 8).map((r) => (
              <button key={r} className="chip" onClick={() => s.select(r)}>{partName(r)}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="steps-controls">
        {status !== 'done' ? (
          <>
            <button className="btn primary" disabled={status === 'blocked'} onClick={() => (anim ? s.playPause() : s.startRemoval(step.id))}>
              {anim?.playing ? '⏸ Pausar animação' : anim ? '▶ Continuar' : '▶ Reproduzir retirada'}
            </button>
            <input
              type="range" min={0} max={1} step={0.01} value={anim?.progress ?? 0} disabled={status === 'blocked'}
              title="Controle manual da separação"
              onChange={(e) => {
                if (!anim) useReelStore.setState({ anim: { kind: 'remove', stepId: step.id, partIds: step.parts.filter((p) => s.parts[p].installed), progress: +e.target.value, playing: false }, explode: 0 });
                else s.setProgress(+e.target.value);
              }}
            />
            <button className="btn" disabled={status === 'blocked'} onClick={() => s.commitRemoval(step.id)}>Confirmar retirada</button>
            <button className="btn" disabled={!anim} onClick={() => s.cancelAnim()}>Restaurar posição</button>
          </>
        ) : (
          <button className="btn" onClick={() => s.reinstallStep(step.id)}>↺ Recolocar peças desta etapa</button>
        )}
        <button className="btn" onClick={() => { s.select(step.parts[0]); s.camera('foco'); }}>Destacar peça</button>
        <button className={`btn ${s.isolateId === step.parts[0] ? 'primary' : ''}`} onClick={() => s.set({ isolateId: s.isolateId === step.parts[0] ? null : step.parts[0] })}>Visualizar encaixe</button>
      </div>

      <div className="step-strip">
        {DISASSEMBLY_STEPS.map((st, i) => (
          <button key={st.id} className={`sstep ${statusOf(i)} ${i === idx ? 'cur' : ''} ${st.virtual ? 'virt' : ''}`} onClick={() => go(i)} title={`${st.id} — ${st.title}`}>{st.id.slice(1)}</button>
        ))}
      </div>
    </div>
  );
}
