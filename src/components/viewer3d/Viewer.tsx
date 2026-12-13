import { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Grid, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { PARTS, PART_MAP } from '../../data/components/parts';
import { useReelStore } from '../../store/useReelStore';
import { PartObject, GhostPart } from './PartObject';
import { AnimationDriver, CameraController, ClippingController, TransformGizmo } from './SceneControllers';
import { ASSEMBLY_STEPS } from '../../data/assembly-sequence/derive';
import { isAtHome } from '../../utils/pose';

/** Iluminação local (sem HDRI externo: funciona offline). */
export function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[6, 10, 8]} intensity={1.6} />
      <directionalLight position={[-8, 4, -6]} intensity={0.6} color="#9fb8ff" />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#202428']} />
        <Lightformer intensity={2.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer intensity={1.4} position={[8, 1, 0]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer intensity={1.0} position={[-8, 1, 2]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} color="#bcd0ff" />
        <Lightformer intensity={0.8} position={[0, 1, 9]} scale={[10, 2, 1]} />
      </Environment>
    </>
  );
}

function Ghosts() {
  const compare = useReelStore((s) => s.compareOriginal);
  const showTarget = useReelStore((s) => s.showTarget);
  const selectedId = useReelStore((s) => s.selectedId);
  const mode = useReelStore((s) => s.mode);
  const asmIdx = useReelStore((s) => s.asmIdx);
  const parts = useReelStore((s) => s.parts);
  const targets = new Set<string>();
  if (showTarget) {
    if (selectedId && !isAtHome(PART_MAP[selectedId], parts[selectedId])) targets.add(selectedId);
    if (mode === 'montagem') ASSEMBLY_STEPS[asmIdx]?.parts.forEach((p) => !parts[p].installed && targets.add(p));
  }
  return (
    <>
      {compare && PARTS.map((d) => <GhostPart key={'o' + d.id} def={d} kind="original" />)}
      {[...targets].map((id) => <GhostPart key={'t' + id} def={PART_MAP[id]} kind="target" />)}
    </>
  );
}

export function Viewer({ active }: { active: boolean }) {
  const select = useReelStore((s) => s.select);
  const down = useRef<[number, number]>([0, 0]);
  return (
    <div className="viewer-wrap" onPointerDown={(e) => (down.current = [e.clientX, e.clientY])}>
    <Canvas
      className="viewer-canvas"
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      camera={{ position: [11, 7.5, 14], fov: 40, near: 0.1, far: 200 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, localClippingEnabled: true }}
      onPointerMissed={(e) => {
        const m = e as MouseEvent;
        if (m.type === 'click' && Math.hypot(m.clientX - down.current[0], m.clientY - down.current[1]) < 6) select(null);
      }}
    >
      <color attach="background" args={['#1b1e22']} />
      <StudioLights />
      <group>
        {PARTS.map((d) => <PartObject key={d.id} def={d} />)}
      </group>
      <Ghosts />
      <Grid position={[0, -4.6, 0]} args={[40, 40]} cellSize={0.5} cellColor="#2b3138" sectionSize={2.5} sectionColor="#39424c" fadeDistance={40} infiniteGrid />
      <OrbitControls makeDefault enableDamping dampingFactor={0.12} minDistance={2} maxDistance={45} />
      <TransformGizmo />
      <CameraController />
      <AnimationDriver />
      <ClippingController />
    </Canvas>
    </div>
  );
}
