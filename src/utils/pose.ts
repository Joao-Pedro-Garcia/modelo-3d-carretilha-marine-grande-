import * as THREE from 'three';
import type { PartDef, PartState, Quat, Vec3 } from '../types';

const D2R = Math.PI / 180;

export function homeQuat(def: PartDef): Quat {
  const [x, y, z] = def.home.rotation;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x * D2R, y * D2R, z * D2R));
  return [q.x, q.y, q.z, q.w];
}

export function homeState(def: PartDef): PartState {
  return {
    position: [...def.home.position] as Vec3,
    quaternion: homeQuat(def),
    installed: true,
    hidden: false,
    conservation: 'nao-avaliado',
    notes: '',
    removedAtStep: null,
    needsCheck: false,
  };
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Pose de retirada parametrizada (p = 0 montada → 1 retirada). Desrosqueia na primeira metade quando aplicável. */
export function removalPose(def: PartDef, p: number): { position: Vec3; quaternion: Quat } {
  const dir = new THREE.Vector3(...def.removalDir).normalize();
  const dist = def.removalDist ?? 2;
  const turns = def.unscrewTurns ?? 0;
  let travel: number;
  let angle = 0;
  if (turns > 0) {
    // primeira fase: gira e avança pouco (rosca); segunda: sai livre
    const a = Math.min(1, p / 0.6);
    const b = Math.max(0, (p - 0.6) / 0.4);
    angle = -turns * 2 * Math.PI * easeInOut(a);
    travel = dist * (0.25 * easeInOut(a) + 0.75 * easeInOut(b));
  } else {
    travel = dist * easeInOut(p);
  }
  const pos = new THREE.Vector3(...def.home.position).addScaledVector(dir, travel);
  const q = new THREE.Quaternion(...homeQuat(def));
  if (angle) q.premultiply(new THREE.Quaternion().setFromAxisAngle(dir, angle));
  return { position: pos.toArray() as Vec3, quaternion: [q.x, q.y, q.z, q.w] };
}

/** Posição "separada" usada ao iniciar o modo montagem (espalha as peças ao redor). */
export function separatedPose(def: PartDef): { position: Vec3; quaternion: Quat } {
  const e = new THREE.Vector3(...def.explode);
  const dir = new THREE.Vector3(...def.removalDir).normalize();
  const pos = new THREE.Vector3(...def.home.position).addScaledVector(e, 1.25).addScaledVector(dir, 1.6);
  return { position: pos.toArray() as Vec3, quaternion: homeQuat(def) };
}

export function lerpPose(
  a: { position: Vec3; quaternion: Quat },
  b: { position: Vec3; quaternion: Quat },
  t: number,
): { position: Vec3; quaternion: Quat } {
  const k = easeInOut(Math.min(1, Math.max(0, t)));
  const p = new THREE.Vector3(...a.position).lerp(new THREE.Vector3(...b.position), k);
  const q = new THREE.Quaternion(...a.quaternion).slerp(new THREE.Quaternion(...b.quaternion), k);
  return { position: p.toArray() as Vec3, quaternion: [q.x, q.y, q.z, q.w] };
}

export interface AlignInfo {
  dist: number;
  angleDeg: number;
  inverted: boolean;
}

/** Compara a pose atual com a original, respeitando simetrias da peça. */
export function alignment(def: PartDef, st: { position: Vec3; quaternion: Quat }): AlignInfo {
  const dist = new THREE.Vector3(...st.position).distanceTo(new THREE.Vector3(...def.home.position));
  const q = new THREE.Quaternion(...st.quaternion);
  const qh = new THREE.Quaternion(...homeQuat(def));
  if (def.symmetryAxis) {
    const ax = new THREE.Vector3(...def.symmetryAxis).normalize();
    const a1 = ax.clone().applyQuaternion(q);
    const a2 = ax.clone().applyQuaternion(qh);
    let dot = Math.max(-1, Math.min(1, a1.dot(a2)));
    const inverted = !def.flipSymmetric && dot < -0.9;
    if (def.flipSymmetric) dot = Math.abs(dot);
    return { dist, angleDeg: (Math.acos(dot) * 180) / Math.PI, inverted };
  }
  const d = Math.min(1, Math.abs(q.dot(qh)));
  const angleDeg = (2 * Math.acos(d) * 180) / Math.PI;
  return { dist, angleDeg, inverted: angleDeg > 150 };
}

export const SNAP_DIST = 0.3;
export const SNAP_ANGLE = 15;
export const NEAR_DIST = 2.5;

export function isAtHome(def: PartDef, st: PartState): boolean {
  const a = alignment(def, st);
  return a.dist < 0.005 && a.angleDeg < 0.5;
}

export const fmt = (n: number, d = 2) => n.toFixed(d).replace('.', ',');
