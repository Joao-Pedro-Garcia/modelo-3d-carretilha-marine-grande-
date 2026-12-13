import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { PartDef } from '../../types';
import { MatContext, PartMaterialSet } from '../../models/reel/materials';
import { PartModel } from '../../models/reel/PartModel';
import { displayedPose, useReelStore } from '../../store/useReelStore';
import { CONF_COLOR } from '../../utils/confidence';
import { ASSEMBLY_STEPS } from '../../data/assembly-sequence/derive';
import { homeQuat } from '../../utils/pose';
import { PART_MAP } from '../../data/components/parts';

/** Peça independente da cena: geometria, pose, seleção e destaque próprios. */
export function PartObject({ def }: { def: PartDef }) {
  const ref = useRef<THREE.Group>(null);
  const mats = useMemo(() => new PartMaterialSet(), []);
  useEffect(() => () => mats.dispose(), [mats]);

  const st = useReelStore((s) => s.parts[def.id]);
  const selected = useReelStore((s) => s.selectedId === def.id);
  const hovered = useReelStore((s) => s.hoveredId === def.id);
  const shellTransparent = useReelStore((s) => s.shellTransparent);
  const showBearings = useReelStore((s) => s.showBearings);
  const colorByConf = useReelStore((s) => s.colorByConfidence);
  const showLabels = useReelStore((s) => s.showLabels);
  const hideRemoved = useReelStore((s) => s.hideRemoved);
  const isolateId = useReelStore((s) => s.isolateId);
  const isCurrentAsm = useReelStore((s) => s.mode === 'montagem' && ASSEMBLY_STEPS[s.asmIdx]?.parts.includes(def.id) && !s.parts[def.id].installed);
  const select = useReelStore((s) => s.select);
  const hover = useReelStore((s) => s.hover);

  const transparentShell = shellTransparent && !!def.shell;
  const relatedToIsolate = !!isolateId && (isolateId === def.id || def.related.includes(isolateId) || !!PART_MAP[isolateId]?.related.includes(def.id));
  const isolated = !!isolateId && !relatedToIsolate;

  useEffect(() => {
    mats.update({
      highlight: selected ? 'selected' : showBearings && def.bearing ? 'bearing' : hovered || isCurrentAsm || (relatedToIsolate && isolateId !== def.id) ? 'hover' : 'none',
      opacity: isolated ? 0.1 : transparentShell ? 0.16 : 1,
      confColor: colorByConf ? CONF_COLOR[def.confidence] : null,
      ghost: null,
    });
  });

  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const s = useReelStore.getState();
    if (s.dragging && s.selectedId === def.id) return; // o gizmo controla a peça durante o arrasto
    const p = displayedPose(s, def.id);
    g.position.set(p.position[0], p.position[1], p.position[2]);
    g.quaternion.set(p.quaternion[0], p.quaternion[1], p.quaternion[2], p.quaternion[3]);
  });

  if (st.hidden || (hideRemoved && !st.installed)) return null;

  const passThrough = transparentShell || isolated;
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (passThrough || e.delta > 6) return;
    e.stopPropagation();
    select(def.id);
  };

  return (
    <group
      ref={ref}
      name={`part:${def.id}`}
      position={st.position}
      quaternion={new THREE.Quaternion(...st.quaternion)}
      onClick={onClick}
      onPointerOver={(e) => { if (passThrough) return; e.stopPropagation(); hover(def.id); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { if (useReelStore.getState().hoveredId === def.id) hover(null); document.body.style.cursor = ''; }}
    >
      <MatContext.Provider value={mats}>
        <PartModel def={def} />
      </MatContext.Provider>
      {(showLabels || (showBearings && def.bearing)) && (
        <Html center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`tag3d conf${def.confidence}`}>{def.num}</div>
        </Html>
      )}
    </group>
  );
}

const noRaycast = () => {};

/** Fantasma (wireframe) na pose original: alvo de encaixe ou comparação com o original. */
export function GhostPart({ def, kind }: { def: PartDef; kind: 'target' | 'original' }) {
  const mats = useMemo(() => {
    const m = new PartMaterialSet();
    m.opts = { ...m.opts, ghost: kind };
    return m;
  }, [kind]);
  useEffect(() => () => mats.dispose(), [mats]);
  const q = useMemo(() => new THREE.Quaternion(...homeQuat(def)), [def]);
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    // fantasmas nunca interceptam cliques
    ref.current?.traverse((o) => { if (o.raycast !== noRaycast) o.raycast = noRaycast; });
  });
  return (
    <group ref={ref} position={def.home.position} quaternion={q}>
      <MatContext.Provider value={mats}>
        <PartModel def={def} />
      </MatContext.Provider>
    </group>
  );
}
