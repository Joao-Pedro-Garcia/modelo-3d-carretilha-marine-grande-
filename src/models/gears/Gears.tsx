import { useMat } from '../reel/materials';
import * as THREE from 'three';
import { cylX, gearX, extrudeX, polarShape, ringX } from '../reel/geo';

/** Coroa de nylon branco (como vista na Caster 200). 53 dentes ILUSTRATIVOS — só a relação 5,3:1 é confirmada. */
export function MainGear() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={gearX(53, 1.22, 1.3, 0.13, 0.16)} material={m.get('nylon')} castShadow />
      <mesh geometry={ringX(0.13, 0.4, -0.12, 0.12)} material={m.get('nylon')} />
    </group>
  );
}

/** Pinhão de nylon branco (C200): 10 dentes ILUSTRATIVOS. */
export function Pinion() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={gearX(10, 0.19, 0.245, 0.11, 0.45)} material={m.get('nylon')} />
      <mesh position={[-0.3, 0, 0]} geometry={ringX(0.11, 0.2, -0.08, 0.08)} material={m.get('nylon')} />
    </group>
  );
}

/** Engrenagem de latão na ponta do sem-fim (vista na C200). Dentes ilustrativos. */
export function WormGear() {
  const m = useMat();
  return <mesh geometry={gearX(18, 0.34, 0.4, 0.09, 0.12)} material={m.get('brass')} />;
}

export function StarDrag() {
  const m = useMat();
  const shape = polarShape((a) => 0.4 + 0.52 * Math.pow(0.5 + 0.5 * Math.cos(5 * a), 2.4), 220, 0.13);
  return (
    <group>
      <mesh geometry={extrudeX('star', shape, 0.14, 0.02)} material={m.get('blue')} castShadow />
      <mesh geometry={ringX(0.13, 0.32, -0.1, 0.1)} material={m.get('chrome')} />
    </group>
  );
}

function oblongWasher(rOut: number, hw: number, hh: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
  const h = new THREE.Path();
  h.moveTo(-hw, -hh); h.lineTo(hw, -hh); h.absarc(hw, 0, hh, -Math.PI / 2, Math.PI / 2, false);
  h.lineTo(-hw, hh); h.absarc(-hw, 0, hh, Math.PI / 2, (3 * Math.PI) / 2, false);
  s.holes.push(h);
  return s;
}

/** 3 arruelas metálicas como na C200: 1 de furo redondo + 2 de furo oblongo. */
export function DragWashers() {
  const m = useMat();
  const ob = extrudeX('oblongWasher', oblongWasher(0.33, 0.06, 0.12), 0.014);
  return (
    <group>
      <mesh position={[-0.02, 0, 0]} geometry={ringX(0.13, 0.33, -0.007, 0.007)} material={m.get('steel')} />
      <mesh position={[0, 0, 0]} geometry={ob} material={m.get('steel')} />
      <mesh position={[0.02, 0, 0]} geometry={ob} material={m.get('steel')} />
    </group>
  );
}

/** Rolamento de roletes unidirecional (anti-reverso infinito). Medidas ILUSTRATIVAS. */
export function RollerBearing() {
  const m = useMat();
  const rollers = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);
  return (
    <group>
      <mesh geometry={ringX(0.25, 0.33, -0.12, 0.12)} material={m.get('steel')} />
      {rollers.map((a) => (
        <mesh key={a} position={[0, 0.205 * Math.sin(a), 0.205 * Math.cos(a)]} geometry={cylX(0.035, 0.2, 8)} material={m.get('chrome')} />
      ))}
    </group>
  );
}

export function HandleShaft() {
  const m = useMat();
  return <mesh geometry={cylX(0.12, 2.2, 16)} material={m.get('steel')} />;
}
