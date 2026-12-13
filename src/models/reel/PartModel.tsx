import { Suspense, useMemo, type ReactElement } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { GeometryKey, PartDef } from '../../types';
import { useMat } from './materials';
import * as Ext from '../external/External';
import * as Int from '../internal/Internal';
import * as Gears from '../gears/Gears';
import * as A4 from '../internal/Adapt400';
import { ThumbScrew, PhillipsScrew } from '../screws/Screws';
import { Bearing } from '../bearings/Bearing';

const PROCEDURAL: Record<GeometryKey, () => ReactElement> = {
  frame: Ext.Frame,
  sidePlateHandle: Ext.SidePlateHandle,
  sidePlateOpposite: Ext.OppositeCap,
  oppositeCap: Ext.OppositeCap,
  foot: Ext.Foot,
  thumbBar: Ext.ThumbBar,
  pillarTop: Ext.Pillar,
  pillarBottom: Ext.Pillar,
  pillarRear: Ext.Pillar,
  wormTube: Ext.WormTube,
  thumbScrew: ThumbScrew,
  phillipsScrew: PhillipsScrew,
  clickerButton: Ext.ClickerButton,
  sideSelector: Ext.SideSelector,
  spool: Int.Spool,
  spoolShaft: Int.SpoolShaft,
  handle: Int.Handle,
  handleKnob: Int.HandleKnob,
  handleNut: Int.HandleNut,
  handleShaft: Gears.HandleShaft,
  starDrag: Gears.StarDrag,
  mainGear: Gears.MainGear,
  pinion: Gears.Pinion,
  dragWasher: Gears.DragWashers,
  castControl: Int.CastControl,
  castWasher: Int.CastWasher,
  centrifugalBrake: Int.CentrifugalBrake,
  worm: Int.Worm,
  wormGear: Gears.WormGear,
  carriage: Int.Carriage,
  lineGuideWire: Int.LineGuideWire,
  pawlCap: Int.PawlCap,
  pawl: Int.Pawl,
  bearing: Bearing,
  rollerBearing: Gears.RollerBearing,
  nutCover: A4.NutCover,
  smallScrew: A4.SmallScrew,
  thinWasher: A4.ThinWasher,
  lockWasher: A4.LockWasher,
  rectPlate: A4.RectPlate,
  bridgePlate: A4.BridgePlate,
  clickerMech: A4.ClickerMech,
  clutchCam: A4.ClutchCam,
  pinionYoke: A4.PinionYoke,
  wormBushing: A4.WormBushing,
};

/** Modelo GLB real (quando `modelUrl` for definido no catálogo). Origem do GLB = pose montada da peça. */
function GlbModel({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const m = useMat();
  const obj = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map((x) => m.adopt(x)) : m.adopt(mesh.material);
        mesh.castShadow = true;
      }
    });
    return c;
  }, [scene, m]);
  return <primitive object={obj} />;
}

export function PartModel({ def }: { def: PartDef }) {
  const Proc = PROCEDURAL[def.geometry];
  if (def.modelUrl) {
    return (
      <Suspense fallback={<Proc />}>
        <GlbModel url={def.modelUrl} />
      </Suspense>
    );
  }
  return <Proc />;
}
