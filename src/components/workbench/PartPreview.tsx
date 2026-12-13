import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Bounds, Center, OrbitControls } from '@react-three/drei';
import type { PartDef } from '../../types';
import { MatContext, PartMaterialSet } from '../../models/reel/materials';
import { PartModel } from '../../models/reel/PartModel';
import { StudioLights } from '../viewer3d/Viewer';
import { CONF_COLOR } from '../../utils/confidence';

/** Visualizador 3D isolado de UMA peça (bancada e comparação com foto). Gira/aproxima livremente. */
export function PartPreview({ def, className }: { def: PartDef; className?: string }) {
  const mats = useMemo(() => new PartMaterialSet(), []);
  const [rot, setRot] = useState<[number, number, number]>([0, 0, 0]);
  const [conf, setConf] = useState(false);
  useEffect(() => () => mats.dispose(), [mats]);
  useEffect(() => setRot([0, 0, 0]), [def.id]);
  useEffect(() => mats.update({ highlight: 'none', opacity: 1, confColor: conf ? CONF_COLOR[def.confidence] : null, ghost: null }), [mats, conf, def]);
  const r = (i: 0 | 1 | 2) => setRot((p) => { const n = [...p] as [number, number, number]; n[i] += Math.PI / 2; return n; });
  return (
    <div className={`preview ${className ?? ''}`}>
      <Canvas dpr={[1, 1.5]} camera={{ position: [4, 3, 5], fov: 35 }}>
        <color attach="background" args={['#16191c']} />
        <StudioLights />
        <Bounds key={def.id} fit clip observe margin={1.4}>
          <Center>
            <group rotation={rot}>
              <MatContext.Provider value={mats}>
                <PartModel def={def} />
              </MatContext.Provider>
            </group>
          </Center>
        </Bounds>
        <OrbitControls makeDefault enableDamping />
      </Canvas>
      <div className="preview-tools">
        <button className="btn sm" onClick={() => r(0)}>Girar X 90°</button>
        <button className="btn sm" onClick={() => r(1)}>Y 90°</button>
        <button className="btn sm" onClick={() => r(2)}>Z 90°</button>
        <button className={`btn sm ${conf ? 'primary' : ''}`} onClick={() => setConf(!conf)}>Cor N{def.confidence}</button>
      </div>
    </div>
  );
}
