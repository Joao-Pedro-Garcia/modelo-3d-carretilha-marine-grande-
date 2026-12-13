import * as THREE from 'three';
import { useMat } from '../reel/materials';
import { cylX, cylY, extrudeX, ringX } from '../reel/geo';
import { H_AXIS } from '../../data/components/geometry-constants';

/**
 * Peças acrescentadas na adaptação Caster 200 → 400.
 * Formatos baseados no que é VISÍVEL nas fotos (C200 de terceiros e da unidade 400 do usuário).
 * Todas as medidas são ILUSTRATIVAS — nenhuma foi medida.
 */

/** Capa da porca: base preta oval + inserto dourado + aba com furo para o parafuso (foto ref-08). */
export function NutCover() {
  const m = useMat();
  return (
    <group>
      <mesh scale={[1, 1.35, 1]} geometry={cylX(0.45, 0.25, 40)} material={m.get('plastic')} castShadow />
      <mesh position={[0.13, 0, 0]} scale={[1, 1.35, 1]} geometry={cylX(0.33, 0.03, 40)} material={m.get('gold')} />
      <mesh position={[0.05, 0.66, 0]} geometry={ringX(0.05, 0.13, -0.05, 0.05, 24)} material={m.get('plastic')} />
    </group>
  );
}

export function SmallScrew() {
  const m = useMat();
  return (
    <group>
      <mesh position={[0.03, 0, 0]} geometry={cylX(0.07, 0.04, 16)} material={m.get('chrome')} />
      <mesh position={[-0.07, 0, 0]} geometry={cylX(0.03, 0.18, 8)} material={m.get('steel')} />
    </group>
  );
}

export function ThinWasher() {
  const m = useMat();
  return <mesh geometry={ringX(0.13, 0.3, -0.01, 0.01, 32)} material={m.get('steel')} />;
}

/** Arruela-trava: disco com recorte em "C" (visto na C200). */
export function LockWasher() {
  const m = useMat();
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.32, 0, Math.PI * 2, false);
  const h = new THREE.Path();
  // recorte em C: arco aberto
  h.absarc(0, 0, 0.2, 0.4, Math.PI * 2 - 0.4, false);
  h.absarc(0, 0, 0.12, Math.PI * 2 - 0.4, 0.4, true);
  s.holes.push(h);
  return <mesh geometry={extrudeX('lockWasher', s, 0.02)} material={m.get('steel')} />;
}

/** Placa espaçadora oval com furo retangular (encaixe no eixo quadrado/achatado). */
export function RectPlate() {
  const m = useMat();
  const s = new THREE.Shape();
  s.absellipse(0, 0, 0.42, 0.62, 0, Math.PI * 2, false, 0);
  const h = new THREE.Path();
  h.moveTo(-0.1, -0.14); h.lineTo(0.1, -0.14); h.lineTo(0.1, 0.14); h.lineTo(-0.1, 0.14); h.lineTo(-0.1, -0.14);
  s.holes.push(h);
  return <mesh geometry={extrudeX('rectPlate', s, 0.04)} material={m.get('steel')} />;
}

/** Placa-ponte triangular metálica: mancal do rolamento do carretel + pino do eixo da manivela. */
export function BridgePlate() {
  const m = useMat();
  // pontos (u = -z, v = y) — triângulo envolvendo o eixo do carretel (0,0) e o eixo da manivela H
  const s = new THREE.Shape();
  const P: [number, number][] = [[-0.55, -0.55], [1.55, 0.2], [0.55, 1.85]];
  s.moveTo(...P[0]); P.slice(1).forEach((p) => s.lineTo(...p)); s.closePath();
  const h = new THREE.Path();
  h.absarc(0, 0, 0.32, 0, Math.PI * 2, true);
  s.holes.push(h);
  return (
    <group>
      <mesh geometry={extrudeX('bridgePlate', s, 0.06)} material={m.get('aluminum')} castShadow />
      <mesh geometry={ringX(0.32, 0.4, -0.1, 0.1)} material={m.get('brass')} />
      <mesh position={[0.05, H_AXIS.y, H_AXIS.z]} geometry={cylX(0.12, 0.16, 16)} material={m.get('steel')} />
    </group>
  );
}

/** Lingueta + mola da catraca do alarme (forma provisória). */
export function ClickerMech() {
  const m = useMat();
  return (
    <group>
      <mesh material={m.get('steel')}><boxGeometry args={[0.05, 0.35, 0.1]} /></mesh>
      <mesh position={[0, -0.25, 0]} geometry={cylY(0.04, 0.2, 8)} material={m.get('chrome')} />
    </group>
  );
}

/** Placa-came da embreagem: setor em meia-lua (visto na C200). */
export function ClutchCam() {
  const m = useMat();
  const s = new THREE.Shape();
  const a0 = THREE.MathUtils.degToRad(200), a1 = THREE.MathUtils.degToRad(320);
  s.absarc(0, 0, 1.45, a0, a1, false);
  s.absarc(0, 0, 1.0, a1, a0, true);
  s.closePath();
  return <mesh geometry={extrudeX('clutchCam', s, 0.05)} material={m.get('steel')} />;
}

/** Disco com 2 molas (provável garfo/yoke do pinhão). */
export function PinionYoke() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={ringX(0.12, 0.38, -0.02, 0.02)} material={m.get('steel')} />
      {[-1, 1].map((d) => (
        <mesh key={d} position={[-0.12, 0.27 * d, 0]} geometry={cylX(0.05, 0.2, 10)} material={m.get('chrome')} />
      ))}
    </group>
  );
}

export function WormBushing() {
  const m = useMat();
  return <mesh geometry={ringX(0.08, 0.17, -0.07, 0.07, 24)} material={m.get('white')} />;
}
