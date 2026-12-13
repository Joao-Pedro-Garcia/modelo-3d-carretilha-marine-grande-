import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { useMat } from '../reel/materials';
import { crossHelix, cylX, cylY, extrudeX, knurledX, memo, ringX, tubeAlong } from '../reel/geo';

export function Spool() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={cylX(1.95, 3.9, 64)} material={m.get('line')} castShadow receiveShadow />
      {[-2.0, 2.0].map((x) => (
        <mesh key={x} position={[x, 0, 0]} geometry={cylX(2.2, 0.1, 72)} material={m.get('gold')} castShadow />
      ))}
      {[-2.1, 2.1].map((x) => (
        <mesh key={'h' + x} position={[x, 0, 0]} geometry={cylX(0.45, 0.12, 32)} material={m.get('aluminum')} />
      ))}
      <mesh geometry={ringX(0.1, 0.42, -2.05, 2.05)} material={m.get('aluminum')} />
    </group>
  );
}

export function SpoolShaft() {
  const m = useMat();
  return <mesh geometry={cylX(0.1, 6.6, 16)} material={m.get('steel')} />;
}

function handleShape() {
  const s = new THREE.Shape();
  const w = 0.36, L = 2.8;
  s.moveTo(-w, -L);
  s.absarc(0, -L, w, Math.PI, 0, false);
  s.lineTo(w, L);
  s.absarc(0, L, w, 0, Math.PI, false);
  s.lineTo(-w, -L);
  // Fileira de furos pequenos em cada braço (unidade 400 do usuário). Quantidade/posição ILUSTRATIVAS.
  for (const side of [1, -1]) {
    for (let i = 0; i < 5; i++) {
      const h = new THREE.Path();
      h.absarc(0, side * (0.85 + i * 0.3), 0.09, 0, Math.PI * 2, true);
      s.holes.push(h);
    }
  }
  return s;
}

/** Braço da manivela dupla (o emblema dourado pertence à capa da porca, peça separada). */
export function Handle() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={extrudeX('handleArm', handleShape(), 0.18, 0.02)} material={m.get('blue')} castShadow />
      <mesh geometry={cylX(0.55, 0.22, 32)} material={m.get('blue')} />
      {[2.5, -2.5].map((y) => (
        <mesh key={y} position={[0.15, y, 0]} geometry={cylX(0.09, 0.3, 12)} material={m.get('chrome')} />
      ))}
    </group>
  );
}

export function HandleKnob() {
  const m = useMat();
  return (
    <group>
      <RoundedBox args={[0.75, 1.1, 0.55]} radius={0.22} smoothness={3} material={m.get('rubber')} castShadow />
      <mesh position={[0.38, 0, 0]} geometry={cylX(0.14, 0.03, 16)} material={m.get('plastic')} />
    </group>
  );
}

export function HandleNut() {
  const m = useMat();
  return <mesh geometry={cylX(0.22, 0.22, 6)} material={m.get('brass')} />;
}

export function CastControl() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={knurledX(0.42, 0.5, 48)} material={m.get('aluminum')} castShadow />
      <mesh position={[0.255, 0, 0]} geometry={cylX(0.36, 0.02, 32)} material={m.get('chrome')} />
    </group>
  );
}

export function CastWasher() {
  const m = useMat();
  // Dois discos de atrito (preto + bege), como na C200.
  return (
    <group>
      <mesh position={[-0.012, 0, 0]} geometry={ringX(0.1, 0.27, -0.01, 0.01, 32)} material={m.get('fiber')} />
      <mesh position={[0.012, 0, 0]} geometry={ringX(0.1, 0.27, -0.01, 0.01, 32)} material={m.get('cream')} />
    </group>
  );
}

/** Freio centrífugo: cubo + 2 pastilhas brancas com bucha de latão (arranjo visto na C200). */
export function CentrifugalBrake() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={cylX(0.3, 0.25, 24)} material={m.get('darkSteel')} />
      {[0, Math.PI].map((a) => (
        <group key={a} rotation={[a, 0, 0]}>
          <mesh position={[0, 0.45, 0]} material={m.get('darkSteel')}>
            <boxGeometry args={[0.05, 0.3, 0.05]} />
          </mesh>
          <mesh position={[0, 0.62, 0]} material={m.get('white')}>
            <boxGeometry args={[0.16, 0.14, 0.14]} />
          </mesh>
          <mesh position={[0, 0.62, 0]} geometry={cylX(0.035, 0.18, 10)} material={m.get('brass')} />
        </group>
      ))}
    </group>
  );
}

export function Worm() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={cylX(0.13, 5.6, 16)} material={m.get('steel')} />
      <mesh geometry={crossHelix(5.3, 0.13, 0.9, 0.025, 1)} material={m.get('darkSteel')} />
      <mesh geometry={crossHelix(5.3, 0.13, 0.9, 0.025, -1)} material={m.get('darkSteel')} />
    </group>
  );
}

export function Carriage() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={cylX(0.36, 0.75, 32)} material={m.get('chrome')} castShadow />
      <mesh position={[0, 0.45, 0]} geometry={cylY(0.2, 0.55, 24)} material={m.get('chrome')} />
      <mesh position={[0, 0.76, 0]} geometry={cylY(0.17, 0.08, 24)} material={m.get('brass')} />
      <mesh position={[0, -0.38, 0]} geometry={cylY(0.24, 0.25, 24)} material={m.get('chrome')} />
    </group>
  );
}

export function LineGuideWire() {
  const m = useMat();
  const pts = [
    new THREE.Vector3(-0.1, 0, 0), new THREE.Vector3(-0.1, 0.8, 0), new THREE.Vector3(-0.1, 1.55, 0),
    new THREE.Vector3(-0.07, 1.68, 0), new THREE.Vector3(0, 1.72, 0), new THREE.Vector3(0.07, 1.68, 0),
    new THREE.Vector3(0.1, 1.55, 0), new THREE.Vector3(0.1, 0.8, 0), new THREE.Vector3(0.1, 0, 0),
  ];
  return <mesh geometry={tubeAlong('wire', pts, 0.035, 80)} material={m.get('brass')} castShadow />;
}

export function PawlCap() {
  const m = useMat();
  const dome = memo('pawlDome', () => new THREE.SphereGeometry(0.22, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2));
  return (
    <group>
      <mesh geometry={cylY(0.22, 0.45, 24)} material={m.get('chrome')} />
      <mesh position={[0, -0.225, 0]} geometry={dome} material={m.get('chrome')} />
    </group>
  );
}

export function Pawl() {
  const m = useMat();
  return (
    <group>
      <mesh material={m.get('brass')}>
        <boxGeometry args={[0.5, 0.1, 0.14]} />
      </mesh>
      <mesh position={[0, -0.18, 0]} geometry={cylY(0.06, 0.28, 12)} material={m.get('brass')} />
    </group>
  );
}
