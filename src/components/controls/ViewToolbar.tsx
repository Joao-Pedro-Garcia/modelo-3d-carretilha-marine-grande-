import { useState } from 'react';
import { useReelStore, type CameraView } from '../../store/useReelStore';
import { Toggle } from '../interface/Common';

const VIEWS: { v: CameraView; l: string }[] = [
  { v: 'iso', l: '3D' }, { v: 'frente', l: 'Frente' }, { v: 'tras', l: 'Trás' }, { v: 'topo', l: 'Topo' },
  { v: 'baixo', l: 'Base' }, { v: 'manivela', l: 'Lado manivela' }, { v: 'oposto', l: 'Lado oposto' },
];

/** Controles de visualização sobre a cena 3D. */
export function ViewToolbar() {
  const s = useReelStore();
  const [open, setOpen] = useState(false);
  const explodeDisabled = s.mode === 'montagem';
  return (
    <div className={`viewbar ${open ? 'open' : ''}`}>
      <button className="viewbar-toggle" onClick={() => setOpen(!open)}>{open ? '◂ Vista' : 'Vista ▸'}</button>
      {open && (
        <div className="viewbar-body">
          <div className="vb-row views">
            {VIEWS.map((x) => <button key={x.v} className="tbtn" onClick={() => s.camera(x.v)}>{x.l}</button>)}
          </div>
          <label className="vb-row slider" title={explodeDisabled ? 'Indisponível no modo montagem' : ''}>
            <span>Vista explodida</span>
            <input type="range" min={0} max={1} step={0.01} value={s.explode} disabled={explodeDisabled}
              onChange={(e) => s.set({ explode: +e.target.value })} />
            <b>{Math.round(s.explode * 100)}%</b>
          </label>
          <div className="vb-row wrap">
            <Toggle on={s.shellTransparent} onClick={() => s.set({ shellTransparent: !s.shellTransparent })} title="Estrutura externa transparente">Transparência</Toggle>
            <Toggle on={s.clip.enabled} onClick={() => s.set({ clip: { ...s.clip, enabled: !s.clip.enabled } })} title="Plano de corte">Corte</Toggle>
            <Toggle on={s.showBearings} onClick={() => s.set({ showBearings: !s.showBearings })}>Rolamentos</Toggle>
            <Toggle on={s.colorByConfidence} onClick={() => s.set({ colorByConfidence: !s.colorByConfidence })} title="Verde N1, âmbar N2, vermelho N3">Cor por confiança</Toggle>
            <Toggle on={s.showLabels} onClick={() => s.set({ showLabels: !s.showLabels })}>Números</Toggle>
            <Toggle on={s.compareOriginal} onClick={() => s.set({ compareOriginal: !s.compareOriginal })} title="Fantasma verde da montagem original">Comparar original</Toggle>
            <Toggle on={s.hideRemoved} onClick={() => s.set({ hideRemoved: !s.hideRemoved })}>Ocultar retiradas</Toggle>
          </div>
          {s.clip.enabled && (
            <div className="vb-row clip">
              <span>Eixo</span>
              {(['x', 'y', 'z'] as const).map((a) => (
                <button key={a} className={`chip ${s.clip.axis === a ? 'on' : ''}`} onClick={() => s.set({ clip: { ...s.clip, axis: a } })}>{a.toUpperCase()}</button>
              ))}
              <input type="range" min={-4} max={4} step={0.05} value={s.clip.offset} onChange={(e) => s.set({ clip: { ...s.clip, offset: +e.target.value } })} />
              <button className="chip" onClick={() => s.set({ clip: { ...s.clip, flip: !s.clip.flip } })}>Inverter</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
