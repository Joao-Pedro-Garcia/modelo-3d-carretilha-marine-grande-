import * as THREE from 'three';
import { useMat, textTexture } from '../reel/materials';
import { arcSectorShape, cylX, extrudeX, latheX, ringX, memo } from '../reel/geo';
import { H_AXIS as H } from '../../data/components/geometry-constants';

/** Estrutura: dois anéis prateados (confirmados) + ponte inferior (ilustrativa). */
export function Frame() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={ringX(2.62, 3.08, 2.2, 2.5)} material={m.get('silverPlate', { side: THREE.DoubleSide })} castShadow />
      <mesh geometry={ringX(2.62, 3.08, -2.5, -2.2)} material={m.get('silverPlate', { side: THREE.DoubleSide })} castShadow />
      <mesh position={[0, -2.85, 0.1]} material={m.get('silverPlate')} castShadow>
        <boxGeometry args={[4.5, 0.25, 1.3]} />
      </mesh>
    </group>
  );
}

const plateProfile: [number, number][] = [
  [0.45, 3.45], [2.75, 3.45], [2.98, 3.38], [3.05, 3.2], [3.05, 2.5], [2.88, 2.5], [2.88, 3.25], [0.45, 3.27], [0.45, 3.45],
];

export function SidePlateHandle() {
  const m = useMat();
  const label = textTexture('5.3:1\nGEAR', { w: 256, h: 160, color: '#d9dde2' });
  const bearing = textTexture('BEARING', { w: 256, h: 64, color: '#cfd3d8' });
  return (
    <group>
      <mesh geometry={latheX('plateH', plateProfile)} material={m.get('blue', { side: THREE.DoubleSide })} castShadow receiveShadow />
      {/* aro prateado da borda */}
      <mesh geometry={ringX(2.98, 3.09, 2.46, 2.56)} material={m.get('chrome')} />
      {/* mancal central (eixo do carretel) */}
      <mesh geometry={ringX(0.3, 0.46, 3.22, 3.47)} material={m.get('chrome')} />
      {/* ressalto do eixo da manivela */}
      <mesh position={[3.62, H.y, H.z]} geometry={cylX(0.42, 0.36)} material={m.get('chrome')} />
      <mesh position={[3.462, 0.95, 1.45]} rotation={[0, Math.PI / 2, 0]} material={m.get('white', { map: label })}>
        <planeGeometry args={[0.8, 0.5]} />
      </mesh>
      <mesh position={[3.462, -1.55, 1.35]} rotation={[0, Math.PI / 2, 0]} material={m.get('white', { map: bearing })}>
        <planeGeometry args={[0.7, 0.18]} />
      </mesh>
    </group>
  );
}

const capProfile: [number, number][] = [
  [0, -3.5], [2.75, -3.5], [2.98, -3.42], [3.05, -3.2], [3.05, -2.5], [2.88, -2.5], [2.88, -3.32], [0, -3.34], [0, -3.5],
];

export function OppositeCap() {
  const m = useMat();
  const logo = textTexture('caster\nHIGH ENDURANCE REEL', { w: 512, h: 200, color: '#e8ecf0', italic: true });
  return (
    <group>
      <mesh geometry={latheX('capO', capProfile)} material={m.get('blue', { side: THREE.DoubleSide })} castShadow receiveShadow />
      <mesh geometry={ringX(2.98, 3.09, -2.56, -2.46)} material={m.get('chrome')} />
      <mesh position={[-3.52, 0, 0]} geometry={cylX(1.95, 0.05, 64)} material={m.get('blue')} />
      <mesh position={[-3.548, 0, 0]} rotation={[0, -Math.PI / 2, 0]} material={m.get('white', { map: logo })}>
        <planeGeometry args={[2.4, 0.95]} />
      </mesh>
      {[45, 135, 225, 315].map((a) => {
        const r = (a * Math.PI) / 180;
        return <mesh key={a} position={[-3.47, 2.45 * Math.sin(r), 2.45 * Math.cos(r)]} geometry={cylX(0.3, 0.1)} material={m.get('blue')} />;
      })}
    </group>
  );
}

export function Foot() {
  const m = useMat();
  return (
    <group>
      <mesh position={[0, 0.05, 0]} material={m.get('aluminum')} castShadow>
        <boxGeometry args={[0.9, 0.35, 1.2]} />
      </mesh>
      <mesh position={[0, -0.2, 0]} material={m.get('aluminum')} castShadow>
        <boxGeometry args={[1.15, 0.1, 4.6]} />
      </mesh>
    </group>
  );
}

export function ThumbBar() {
  const m = useMat();
  const t = textTexture('CA400 3BiL', { w: 512, h: 128, color: '#d6b25a' });
  const a = (-100 * Math.PI) / 180;
  return (
    <group>
      <mesh geometry={extrudeX('thumb', arcSectorShape(2.7, 2.95, 55, 150), 4.3, 0.03)} material={m.get('plastic')} castShadow />
      <mesh position={[0.4, 2.985 * Math.sin(-a), 2.985 * Math.cos(-a)]} rotation={[a, 0, 0]} material={m.get('white', { map: t })}>
        <planeGeometry args={[1.8, 0.42]} />
      </mesh>
    </group>
  );
}

export function Pillar() {
  const m = useMat();
  return <mesh geometry={cylX(0.13, 4.9)} material={m.get('chrome')} castShadow />;
}

export function WormTube() {
  const m = useMat();
  return (
    <group>
      <mesh geometry={cylX(0.24, 5.0, 40)} material={m.get('chrome', { side: THREE.DoubleSide })} castShadow />
      <mesh position={[0, -0.235, 0]} material={m.get('darkSteel')}>
        <boxGeometry args={[4.6, 0.03, 0.1]} />
      </mesh>
    </group>
  );
}

export function ClickerButton() {
  const m = useMat();
  return (
    <group>
      <mesh material={m.get('plastic')}>
        <boxGeometry args={[0.34, 0.3, 0.5]} />
      </mesh>
      {[-0.15, -0.05, 0.05, 0.15].map((z) => (
        <mesh key={z} position={[0, 0.17, z]} material={m.get('plastic')}>
          <boxGeometry args={[0.3, 0.05, 0.04]} />
        </mesh>
      ))}
    </group>
  );
}

export function SideSelector() {
  const m = useMat();
  const g = extrudeX('selector', arcSectorShape(2.3, 2.72, 162, 202), 0.12, 0.02);
  const ridges = memo('selRidges', () => new THREE.BoxGeometry(0.06, 0.05, 0.36));
  return (
    <group>
      <mesh geometry={g} material={m.get('plastic')} />
      {[170, 178, 186, 194].map((a) => {
        const r = (a * Math.PI) / 180;
        return <mesh key={a} geometry={ridges} position={[-0.08, 2.51 * Math.sin(r), 2.51 * Math.cos(r)]} rotation={[-(a - 90) * Math.PI / 180, 0, 0]} material={m.get('rubber')} />;
      })}
    </group>
  );
}
