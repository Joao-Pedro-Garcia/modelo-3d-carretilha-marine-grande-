import { useMat } from '../reel/materials';
import { ringX } from '../reel/geo';

/** Rolamento de esferas genérico (dimensões ILUSTRATIVAS — medir a peça real). */
export function Bearing() {
  const m = useMat();
  const balls = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);
  return (
    <group>
      <mesh geometry={ringX(0.235, 0.3, -0.09, 0.09)} material={m.get('steel')} />
      <mesh geometry={ringX(0.1, 0.155, -0.09, 0.09)} material={m.get('steel')} />
      <mesh geometry={ringX(0.155, 0.235, -0.07, -0.06)} material={m.get('darkSteel')} />
      {balls.map((a) => (
        <mesh key={a} position={[0, 0.195 * Math.sin(a), 0.195 * Math.cos(a)]} material={m.get('chrome')}>
          <sphereGeometry args={[0.042, 10, 8]} />
        </mesh>
      ))}
    </group>
  );
}
