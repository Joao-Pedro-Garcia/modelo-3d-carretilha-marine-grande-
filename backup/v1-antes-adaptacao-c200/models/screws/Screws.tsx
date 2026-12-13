import { useMat } from '../reel/materials';
import { cylX, knurledX } from '../reel/geo';

/** Parafuso de cabeça serrilhada com fenda (tampa do lado da manivela). Comprimento de rosca ilustrativo. */
export function ThumbScrew() {
  const m = useMat();
  return (
    <group>
      <mesh position={[0.14, 0, 0]} geometry={knurledX(0.2, 0.28, 28)} material={m.get('chrome')} />
      <mesh position={[0.285, 0, 0]} material={m.get('darkSteel')}>
        <boxGeometry args={[0.02, 0.05, 0.34]} />
      </mesh>
      <mesh position={[-0.35, 0, 0]} geometry={cylX(0.07, 0.7, 12)} material={m.get('steel')} />
    </group>
  );
}

/** Parafuso Phillips (tampa oposta). */
export function PhillipsScrew() {
  const m = useMat();
  return (
    <group>
      <mesh position={[-0.05, 0, 0]} geometry={cylX(0.16, 0.1, 24, 0.13)} material={m.get('chrome')} />
      <mesh position={[-0.1, 0, 0]} material={m.get('darkSteel')}>
        <boxGeometry args={[0.02, 0.04, 0.2]} />
      </mesh>
      <mesh position={[-0.1, 0, 0]} material={m.get('darkSteel')}>
        <boxGeometry args={[0.02, 0.2, 0.04]} />
      </mesh>
      <mesh position={[0.3, 0, 0]} geometry={cylX(0.06, 0.6, 12)} material={m.get('steel')} />
    </group>
  );
}
