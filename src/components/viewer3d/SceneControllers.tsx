import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { TransformControls } from '@react-three/drei';
import * as THREE from 'three';
import { useReelStore, type CameraView } from '../../store/useReelStore';
import { PART_MAP } from '../../data/components/parts';
import type { Quat, Vec3 } from '../../types';

/** Avança as animações de retirada/encaixe/demonstração. */
export function AnimationDriver() {
  useFrame((_, dt) => {
    const s = useReelStore.getState();
    if (s.anim?.playing) s.tick(Math.min(dt, 0.05));
  });
  return null;
}

const VIEWS: Record<Exclude<CameraView, 'foco'>, [number, number, number]> = {
  iso: [11, 7.5, 14],
  frente: [0, 1, 17],
  tras: [0, 1, -17],
  topo: [0.01, 17, 0.5],
  baixo: [0.01, -17, 0.5],
  manivela: [17, 1, 0.01],
  oposto: [-17, 1, 0.01],
};

/** Movimenta a câmera de forma suave para as vistas predefinidas ou para focar a peça selecionada. */
export function CameraController() {
  const { camera, controls } = useThree() as unknown as { camera: THREE.PerspectiveCamera; controls: { target: THREE.Vector3; update: () => void } | null };
  const cmd = useReelStore((s) => s.cameraCmd);
  const anim = useRef<{ fromP: THREE.Vector3; toP: THREE.Vector3; fromT: THREE.Vector3; toT: THREE.Vector3; t: number } | null>(null);

  useEffect(() => {
    if (!cmd || !controls) return;
    let toT = new THREE.Vector3(0, 0, 0);
    let toP: THREE.Vector3;
    if (cmd.view === 'foco') {
      const s = useReelStore.getState();
      const sel = s.selectedId;
      if (!sel) return;
      const p = s.parts[sel].position;
      toT = new THREE.Vector3(...p);
      const dir = camera.position.clone().sub(controls.target).normalize();
      toP = toT.clone().addScaledVector(dir, 6);
    } else {
      toP = new THREE.Vector3(...VIEWS[cmd.view]);
      const aspect = camera.aspect;
      if (aspect < 0.8) toP.multiplyScalar(1.45);
    }
    anim.current = { fromP: camera.position.clone(), toP, fromT: controls.target.clone(), toT, t: 0 };
  }, [cmd, camera, controls]);

  useFrame((_, dt) => {
    const a = anim.current;
    if (!a || !controls) return;
    a.t = Math.min(1, a.t + dt / 0.6);
    const k = 1 - Math.pow(1 - a.t, 3);
    camera.position.lerpVectors(a.fromP, a.toP, k);
    controls.target.lerpVectors(a.fromT, a.toT, k);
    controls.update();
    if (a.t >= 1) anim.current = null;
  });
  return null;
}

/** Modo de corte: plano de recorte global aplicado a toda a cena. */
export function ClippingController() {
  const gl = useThree((s) => s.gl);
  const clip = useReelStore((s) => s.clip);
  const plane = useMemo(() => new THREE.Plane(), []);
  useEffect(() => {
    if (!clip.enabled) {
      gl.clippingPlanes = [];
      return;
    }
    const n = new THREE.Vector3(clip.axis === 'x' ? 1 : 0, clip.axis === 'y' ? 1 : 0, clip.axis === 'z' ? 1 : 0);
    // mantém o lado "atrás" do plano: n·p ≤ offset (ou o oposto quando invertido)
    const sign = clip.flip ? 1 : -1;
    plane.set(n.multiplyScalar(sign), -sign * clip.offset);
    gl.clippingPlanes = [plane];
  }, [clip, gl, plane]);
  return null;
}

/** Gizmo de mover/girar a peça selecionada (mouse e toque). */
export function TransformGizmo() {
  const scene = useThree((s) => s.scene);
  const selectedId = useReelStore((s) => s.selectedId);
  const tmode = useReelStore((s) => s.transformMode);
  const mode = useReelStore((s) => s.mode);
  const hidden = useReelStore((s) => (s.selectedId ? s.parts[s.selectedId]?.hidden : true));
  const animating = useReelStore((s) => !!s.anim && !!s.selectedId && s.anim.partIds.includes(s.selectedId));
  const [obj, setObj] = useState<THREE.Object3D | null>(null);

  useEffect(() => {
    if (!selectedId) return setObj(null);
    // aguarda o objeto ser montado
    const id = requestAnimationFrame(() => setObj(scene.getObjectByName(`part:${selectedId}`) ?? null));
    return () => cancelAnimationFrame(id);
  }, [selectedId, scene, hidden]);

  if (!obj || !selectedId || tmode === 'none' || hidden || animating || mode === 'bancada' || mode === 'registro') return null;
  const touch = typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches;

  return (
    <TransformControls
      object={obj}
      mode={tmode}
      size={touch ? 1.35 : 0.85}
      onMouseDown={() => useReelStore.getState().set({ dragging: true })}
      onMouseUp={() => {
        const s = useReelStore.getState();
        const id = s.selectedId!;
        const d = PART_MAP[id];
        const st = s.parts[id];
        const p = obj.position.clone();
        if (st.installed && s.explode > 0) p.sub(new THREE.Vector3(...d.explode).multiplyScalar(s.explode));
        const q = obj.quaternion;
        s.set({ dragging: false });
        const changed = p.distanceTo(new THREE.Vector3(...st.position)) > 1e-4 || Math.abs(q.dot(new THREE.Quaternion(...st.quaternion))) < 0.99999;
        if (changed) s.setPose(id, p.toArray() as Vec3, [q.x, q.y, q.z, q.w] as Quat, `${tmode === 'rotate' ? 'Girou' : 'Arrastou'}: ${d.name}`);
      }}
    />
  );
}
