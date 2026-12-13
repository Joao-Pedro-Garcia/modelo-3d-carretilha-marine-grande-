import { useReelStore } from '../../store/useReelStore';

/** Controles precisos por botão (essenciais no celular, onde o gizmo é pequeno). */
export function NudgePad({ id }: { id: string }) {
  const nudge = useReelStore((s) => s.nudge);
  const rotateBy = useReelStore((s) => s.rotateBy);
  const step = useReelStore((s) => s.nudgeStep);
  const set = useReelStore((s) => s.set);
  const axes = [0, 1, 2] as const;
  return (
    <div className="nudge">
      <div className="nudge-row">
        <span className="lbl">Passo</span>
        {[0.05, 0.2, 0.5, 1].map((v) => (
          <button key={v} className={`chip ${step === v ? 'on' : ''}`} onClick={() => set({ nudgeStep: v })}>{String(v).replace('.', ',')}</button>
        ))}
      </div>
      <div className="nudge-grid">
        {axes.map((ax) => (
          <div key={ax} className={`axis ax${ax}`}>
            <span>{'XYZ'[ax]}</span>
            <button onClick={() => nudge(id, ax, -step)} title={`Mover -${'XYZ'[ax]}`}>−</button>
            <button onClick={() => nudge(id, ax, step)} title={`Mover +${'XYZ'[ax]}`}>+</button>
            <button onClick={() => rotateBy(id, ax, -15)} title={`Girar -15° em ${'XYZ'[ax]}`}>⟲</button>
            <button onClick={() => rotateBy(id, ax, 15)} title={`Girar +15° em ${'XYZ'[ax]}`}>⟳</button>
            <button onClick={() => rotateBy(id, ax, 180)} title={`Virar 180° em ${'XYZ'[ax]}`}>180°</button>
          </div>
        ))}
      </div>
      <p className="tiny muted">X = lado da manivela · Y = para cima · Z = frente (guia de linha)</p>
    </div>
  );
}
