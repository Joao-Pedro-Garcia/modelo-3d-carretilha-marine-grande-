import { useMat } from '../reel/materials';
import { cylX, gearX, extrudeX, polarShape, ringX } from '../reel/geo';

/** Coroa: 53 dentes ILUSTRATIVOS (só a relação 5,3:1 é confirmada). */
export function MainGear() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={gearX(53, 1.22, 1.3, 0.13, 0.16)} material={m.get('brass')} castShadow />
      <mesh geometry={ringX(0.13, 0.4, -0.12, 0.12)} material={m.get('brass')} />
    </group>
  );
}

/** Pinhão: 10 dentes ILUSTRATIVOS. */
export function Pinion() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={gearX(10, 0.19, 0.245, 0.11, 0.45)} material={m.get('steel')} />
      <mesh position={[-0.3, 0, 0]} geometry={ringX(0.11, 0.2, -0.08, 0.08)} material={m.get('steel')} />
    </group>
  );
}

export function WormGear() {
  const m = useMat();
  return <mesh geometry={gearX(14, 0.34, 0.4, 0.09, 0.14)} material={m.get('brass')} />;
}

export function AntiReverse() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={gearX(12, 0.45, 0.56, 0.13, 0.1)} material={m.get('darkSteel')} />
      <mesh position={[0, 0.66, 0.2]} rotation={[0.5, 0, 0]} material={m.get('steel')}>
        <boxGeometry args={[0.08, 0.08, 0.45]} />
      </mesh>
    </group>
  );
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

export function DragWashers() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={ringX(0.14, 0.62, -0.15, -0.09)} material={m.get('fiber')} />
      <mesh geometry={ringX(0.14, 0.6, -0.06, 0.0)} material={m.get('steel')} />
      <mesh geometry={ringX(0.14, 0.62, 0.03, 0.09)} material={m.get('fiber')} />
      <mesh geometry={ringX(0.14, 0.6, 0.12, 0.17)} material={m.get('steel')} />
    </group>
  );
}

export function HandleShaft() {
  const m = useMat();
  return <mesh geometry={cylX(0.12, 2.2, 16)} material={m.get('steel')} />;
}
