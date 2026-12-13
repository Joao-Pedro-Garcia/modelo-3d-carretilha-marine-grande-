import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { ConservationState, HistoryEntry, Mode, PartState, Quat, Vec3 } from '../types';
import { PARTS, PART_MAP } from '../data/components/parts';
import { DISASSEMBLY_STEPS } from '../data/disassembly-sequence/steps';
import { ASSEMBLY_STEPS, STEP_OF_PART, installObstructions, installPrerequisites } from '../data/assembly-sequence/derive';
import { alignment, homeQuat, homeState, lerpPose, removalPose, separatedPose, SNAP_ANGLE, SNAP_DIST } from '../utils/pose';

type Parts = Record<string, PartState>;
interface Snapshot { parts: Parts; disIdx: number; asmIdx: number; label: string }

export type AnimKind = 'remove' | 'demo' | 'install';
export interface AnimState {
  kind: AnimKind;
  stepId?: string;
  partIds: string[];
  progress: number; // remove/install: 0..1 ; demo: 0..2 (ida e volta)
  playing: boolean;
  from?: Record<string, { position: Vec3; quaternion: Quat }>;
}

export type CameraView = 'iso' | 'frente' | 'tras' | 'topo' | 'baixo' | 'manivela' | 'oposto' | 'foco';
export type ClipAxis = 'x' | 'y' | 'z';
export type TransformMode = 'translate' | 'rotate' | 'none';

export interface Toast { id: number; text: string; kind: 'info' | 'ok' | 'warn' | 'error' }

export interface ReelState {
  mode: Mode;
  parts: Parts;
  selectedId: string | null;
  hoveredId: string | null;
  explode: number;
  shellTransparent: boolean;
  clip: { enabled: boolean; axis: ClipAxis; offset: number; flip: boolean };
  showBearings: boolean;
  colorByConfidence: boolean;
  showLabels: boolean;
  compareOriginal: boolean;
  hideRemoved: boolean;
  showTarget: boolean;
  transformMode: TransformMode;
  nudgeStep: number;
  disIdx: number;
  asmIdx: number;
  anim: AnimState | null;
  log: HistoryEntry[];
  past: Snapshot[];
  future: Snapshot[];
  toasts: Toast[];
  cameraCmd: { view: CameraView; t: number } | null;
  benchPartId: string | null;
  leftOpen: boolean;
  rightOpen: boolean;
  bottomOpen: boolean;
  dragging: boolean;
  /** Visualizar encaixe: isola a peça e suas relacionadas (as demais ficam translúcidas). */
  isolateId: string | null;

  // ações
  setMode: (m: Mode) => void;
  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  set: (p: Partial<ReelState>) => void;
  toast: (text: string, kind?: Toast['kind']) => void;
  dismissToast: (id: number) => void;
  setPose: (id: string, position: Vec3, quaternion: Quat, label?: string) => void;
  nudge: (id: string, axis: 0 | 1 | 2, amount: number) => void;
  rotateBy: (id: string, axis: 0 | 1 | 2, deg: number) => void;
  toggleHidden: (id: string) => void;
  showAll: () => void;
  restorePart: (id: string) => void;
  restoreAll: () => void;
  resetScene: () => void;
  setConservation: (id: string, c: ConservationState) => void;
  setNotes: (id: string, n: string) => void;
  camera: (v: CameraView) => void;
  // desmontagem
  canRemoveStep: (stepId: string) => { ok: boolean; blockers: string[] };
  startRemoval: (stepId: string) => void;
  commitRemoval: (stepId: string) => void;
  reinstallStep: (stepId: string) => void;
  demoPart: (id: string) => void;
  // montagem
  canInstall: (id: string) => { ok: boolean; missing: string[]; obstruct: string[] };
  separateAll: () => void;
  approach: (id: string) => void;
  installPart: (id: string) => void;
  commitInstall: (ids: string[]) => void;
  // animação
  playPause: () => void;
  setProgress: (p: number) => void;
  cancelAnim: () => void;
  tick: (dt: number) => void;
  // histórico
  undo: () => void;
  redo: () => void;
  importProject: (data: { parts: Parts; log?: HistoryEntry[]; disIdx?: number; asmIdx?: number }) => void;
}

export const initialParts = (): Parts => Object.fromEntries(PARTS.map((p) => [p.id, homeState(p)]));
const clone = (p: Parts): Parts => JSON.parse(JSON.stringify(p));
const name = (id: string) => PART_MAP[id]?.name ?? id;
let toastId = 1;

export const useReelStore = create<ReelState>()(
  persist(
    (set, get) => {
      /** Registra snapshot para desfazer + entrada no histórico. */
      const commit = (label: string, mutate: (s: ReelState) => Partial<ReelState>) => {
        const s = get();
        const snap: Snapshot = { parts: clone(s.parts), disIdx: s.disIdx, asmIdx: s.asmIdx, label };
        const patch = mutate(s);
        set({
          ...patch,
          past: [...s.past.slice(-79), snap],
          future: [],
          log: [...s.log.slice(-299), { t: Date.now(), text: label }],
        });
      };
      const patchPart = (parts: Parts, id: string, p: Partial<PartState>): Parts => ({ ...parts, [id]: { ...parts[id], ...p } });

      return {
        mode: 'livre',
        parts: initialParts(),
        selectedId: null,
        hoveredId: null,
        explode: 0,
        shellTransparent: false,
        clip: { enabled: false, axis: 'z', offset: 0, flip: false },
        showBearings: false,
        colorByConfidence: false,
        showLabels: false,
        compareOriginal: false,
        hideRemoved: false,
        showTarget: true,
        transformMode: 'translate',
        nudgeStep: 0.2,
        disIdx: 0,
        asmIdx: 0,
        anim: null,
        log: [],
        past: [],
        future: [],
        toasts: [],
        cameraCmd: null,
        benchPartId: null,
        leftOpen: typeof window !== 'undefined' ? window.innerWidth > 900 : true,
        rightOpen: typeof window !== 'undefined' ? window.innerWidth > 900 : true,
        bottomOpen: true,
        dragging: false,
        isolateId: null,

        setMode: (m) => {
          get().cancelAnim();
          const patch: Partial<ReelState> = { mode: m };
          if (m === 'montagem') {
            patch.explode = 0;
            const parts = get().parts;
            const first = ASSEMBLY_STEPS.findIndex((st) => st.parts.some((p) => !parts[p].installed));
            if (first >= 0) patch.asmIdx = first;
          }
          if (m === 'desmontagem') {
            const parts = get().parts;
            const first = DISASSEMBLY_STEPS.findIndex((st) => st.parts.some((p) => parts[p].installed));
            if (first >= 0) patch.disIdx = first;
          }
          set(patch);
          get().camera('iso');
        },
        select: (id) => set({ selectedId: id }),
        hover: (id) => set({ hoveredId: id }),
        set: (p) => set(p),
        toast: (text, kind = 'info') => {
          const id = toastId++;
          set({ toasts: [...get().toasts.slice(-3), { id, text, kind }] });
          setTimeout(() => get().dismissToast(id), kind === 'error' || kind === 'warn' ? 6000 : 3500);
        },
        dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),

        setPose: (id, position, quaternion, label) =>
          commit(label ?? `Movimentou: ${name(id)}`, (s) => ({ parts: patchPart(s.parts, id, { position, quaternion }) })),
        nudge: (id, axis, amount) => {
          const p = [...get().parts[id].position] as Vec3;
          p[axis] += amount;
          commit(`Deslocou ${'XYZ'[axis]} ${amount > 0 ? '+' : ''}${amount.toFixed(2)}: ${name(id)}`, (s) => ({ parts: patchPart(s.parts, id, { position: p }) }));
        },
        rotateBy: (id, axis, deg) => {
          const [x, y, z, w] = get().parts[id].quaternion;
          const ax = [0, 0, 0] as Vec3;
          ax[axis] = 1;
          // rotação em torno do eixo do mundo
          const s2 = Math.sin((deg * Math.PI) / 360), c2 = Math.cos((deg * Math.PI) / 360);
          const r = [ax[0] * s2, ax[1] * s2, ax[2] * s2, c2];
          const q: Quat = [
            r[3] * x + r[0] * w + r[1] * z - r[2] * y,
            r[3] * y - r[0] * z + r[1] * w + r[2] * x,
            r[3] * z + r[0] * y - r[1] * x + r[2] * w,
            r[3] * w - r[0] * x - r[1] * y - r[2] * z,
          ];
          commit(`Girou ${deg}° em ${'XYZ'[axis]}: ${name(id)}`, (s) => ({ parts: patchPart(s.parts, id, { quaternion: q }) }));
        },
        toggleHidden: (id) => {
          const h = !get().parts[id].hidden;
          commit(`${h ? 'Ocultou' : 'Exibiu'}: ${name(id)}`, (s) => ({ parts: patchPart(s.parts, id, { hidden: h }) }));
        },
        showAll: () => commit('Exibiu todas as peças', (s) => ({
          parts: Object.fromEntries(Object.entries(s.parts).map(([k, v]) => [k, { ...v, hidden: false }])),
        })),
        restorePart: (id) => {
          const s = get();
          const def = PART_MAP[id];
          if (!s.parts[id].installed) {
            const c = s.canInstall(id);
            if (!c.ok) {
              s.toast(`Não é possível recolocar "${def.name}": ${c.missing.length ? 'instale antes ' + c.missing.map(name).join(', ') : ''}${c.obstruct.length ? ' retire antes ' + c.obstruct.map(name).join(', ') : ''}`, 'warn');
              return;
            }
          }
          commit(`Restaurou posição original: ${def.name}`, (st) => ({
            parts: patchPart(st.parts, id, { position: [...def.home.position] as Vec3, quaternion: homeQuat(def), installed: true, removedAtStep: null }),
          }));
        },
        restoreAll: () => {
          get().cancelAnim();
          commit('Voltou à configuração completamente montada', (s) => ({
            explode: 0,
            disIdx: 0,
            asmIdx: 0,
            parts: Object.fromEntries(PARTS.map((d) => [d.id, { ...homeState(d), conservation: s.parts[d.id].conservation, notes: s.parts[d.id].notes }])),
          }));
        },
        resetScene: () => {
          get().cancelAnim();
          commit('Reinicializou a cena', (s) => ({
            explode: 0, disIdx: 0, asmIdx: 0, selectedId: null, shellTransparent: false, compareOriginal: false,
            clip: { ...s.clip, enabled: false, offset: 0 }, colorByConfidence: false, showBearings: false, hideRemoved: false,
            parts: Object.fromEntries(PARTS.map((d) => [d.id, { ...homeState(d), conservation: s.parts[d.id].conservation, notes: s.parts[d.id].notes }])),
          }));
          get().camera('iso');
        },
        setConservation: (id, c) => commit(`Estado de conservação de "${name(id)}": ${c}`, (s) => ({ parts: patchPart(s.parts, id, { conservation: c }) })),
        setNotes: (id, n) => set({ parts: patchPart(get().parts, id, { notes: n }) }),
        camera: (v) => set({ cameraCmd: { view: v, t: Date.now() } }),

        // ───────── DESMONTAGEM ─────────
        canRemoveStep: (stepId) => {
          const st = DISASSEMBLY_STEPS.find((s) => s.id === stepId)!;
          const blockers = st.blockedBy.filter((b) => get().parts[b]?.installed);
          return { ok: blockers.length === 0, blockers };
        },
        startRemoval: (stepId) => {
          const s = get();
          const st = DISASSEMBLY_STEPS.find((x) => x.id === stepId)!;
          const c = s.canRemoveStep(stepId);
          if (!c.ok) {
            s.toast(`Bloqueado: retire antes ${c.blockers.map(name).join(', ')}`, 'warn');
            return;
          }
          if (st.parts.every((p) => !s.parts[p].installed)) {
            s.toast('Esta etapa já foi concluída.', 'info');
            return;
          }
          set({ anim: { kind: 'remove', stepId, partIds: st.parts.filter((p) => s.parts[p].installed), progress: s.anim?.stepId === stepId ? s.anim.progress : 0, playing: true }, explode: 0 });
        },
        commitRemoval: (stepId) => {
          const st = DISASSEMBLY_STEPS.find((x) => x.id === stepId)!;
          const c = get().canRemoveStep(stepId);
          if (!c.ok) {
            get().toast(`Bloqueado: retire antes ${c.blockers.map(name).join(', ')}`, 'warn');
            return;
          }
          commit(`Etapa ${st.id} — retirada: ${st.parts.map(name).join(', ')}`, (s) => {
            let parts = s.parts;
            for (const id of st.parts) {
              if (!parts[id].installed) continue;
              const pose = removalPose(PART_MAP[id], 1);
              parts = patchPart(parts, id, { ...pose, installed: false, removedAtStep: st.id, needsCheck: false });
            }
            const idx = DISASSEMBLY_STEPS.findIndex((x) => x.id === stepId);
            return { parts, anim: null, disIdx: Math.min(DISASSEMBLY_STEPS.length - 1, Math.max(s.disIdx, idx + 1)) };
          });
          get().toast(`Etapa ${st.id} concluída`, 'ok');
        },
        reinstallStep: (stepId) => {
          const st = DISASSEMBLY_STEPS.find((x) => x.id === stepId)!;
          for (const id of st.parts) {
            const c = get().canInstall(id);
            if (!c.ok && c.missing.length) {
              get().toast(`Para recolocar, instale antes: ${c.missing.map(name).join(', ')}`, 'warn');
              return;
            }
          }
          commit(`Etapa ${st.id} — peças recolocadas`, (s) => {
            let parts = s.parts;
            for (const id of st.parts) {
              const d = PART_MAP[id];
              parts = patchPart(parts, id, { position: [...d.home.position] as Vec3, quaternion: homeQuat(d), installed: true, removedAtStep: null });
            }
            return { parts, anim: null };
          });
        },
        demoPart: (id) => {
          const s = get();
          if (!s.parts[id].installed) {
            s.toast('A peça já está fora da posição montada.', 'info');
            return;
          }
          set({ anim: { kind: 'demo', partIds: [id], progress: 0, playing: true } });
        },

        // ───────── MONTAGEM ─────────
        canInstall: (id) => {
          const parts = get().parts;
          const missing = installPrerequisites(id).filter((p) => !parts[p].installed);
          const obstruct = installObstructions(id).filter((p) => parts[p].installed);
          return { ok: missing.length === 0 && obstruct.length === 0, missing, obstruct };
        },
        separateAll: () => {
          get().cancelAnim();
          commit('Montagem: todas as peças separadas (estado desmontado virtual)', (s) => {
            const parts = { ...s.parts };
            for (const d of PARTS) {
              if (d.structural) continue;
              parts[d.id] = { ...parts[d.id], ...separatedPose(d), installed: false, needsCheck: false, removedAtStep: STEP_OF_PART[d.id]?.id ?? null, hidden: false };
            }
            return { parts, asmIdx: 0, explode: 0 };
          });
        },
        approach: (id) => {
          const d = PART_MAP[id];
          const dir = d.removalDir;
          const k = 1.2;
          const pos: Vec3 = [d.home.position[0] + dir[0] * k, d.home.position[1] + dir[1] * k, d.home.position[2] + dir[2] * k];
          commit(`Aproximou do encaixe: ${d.name}`, (s) => ({ parts: patchPart(s.parts, id, { position: pos }) }));
        },
        installPart: (id) => {
          const s = get();
          const d = PART_MAP[id];
          const st = s.parts[id];
          if (st.installed) return s.toast('Peça já instalada.', 'info');
          const c = s.canInstall(id);
          if (!c.ok) {
            if (c.missing.length) s.toast(`Ordem incorreta — instale antes: ${c.missing.map(name).join(', ')}`, 'error');
            else s.toast(`Caminho obstruído — retire antes: ${c.obstruct.map(name).join(', ')}`, 'error');
            return;
          }
          const a = alignment(d, st);
          if (a.inverted) return s.toast(`"${d.name}" está INVERTIDA. Gire 180° antes de encaixar.`, 'error');
          if (a.dist > SNAP_DIST || a.angleDeg > SNAP_ANGLE)
            return s.toast(`Ainda não alinhada: distância ${a.dist.toFixed(2)} (máx ${SNAP_DIST}), ângulo ${a.angleDeg.toFixed(0)}° (máx ${SNAP_ANGLE}°).`, 'warn');
          set({ anim: { kind: 'install', partIds: [id], progress: 0, playing: true, from: { [id]: { position: st.position, quaternion: st.quaternion } } } });
        },
        commitInstall: (ids) => {
          commit(`Instalada: ${ids.map(name).join(', ')}`, (s) => {
            let parts = s.parts;
            for (const id of ids) {
              const d = PART_MAP[id];
              const step = STEP_OF_PART[id];
              parts = patchPart(parts, id, {
                position: [...d.home.position] as Vec3, quaternion: homeQuat(d), installed: true, removedAtStep: null,
                needsCheck: d.confidence === 3 || !!step?.virtual,
              });
            }
            // avança a etapa de montagem quando a atual estiver completa
            let asmIdx = s.asmIdx;
            while (asmIdx < ASSEMBLY_STEPS.length - 1 && ASSEMBLY_STEPS[asmIdx].parts.every((p) => parts[p].installed)) asmIdx++;
            return { parts, anim: null, asmIdx };
          });
          get().toast(`Instalada: ${ids.map(name).join(', ')}`, 'ok');
        },

        // ───────── ANIMAÇÃO ─────────
        playPause: () => {
          const a = get().anim;
          if (!a) return;
          if (!a.playing && a.kind === 'remove' && a.progress >= 1) return;
          set({ anim: { ...a, playing: !a.playing } });
        },
        setProgress: (p) => {
          const a = get().anim;
          if (!a) return;
          set({ anim: { ...a, progress: p, playing: false } });
        },
        cancelAnim: () => set({ anim: null }),
        tick: (dt) => {
          const a = get().anim;
          if (!a || !a.playing) return;
          const dur = a.kind === 'remove' ? 2.4 : a.kind === 'demo' ? 1.6 : 0.7;
          const end = a.kind === 'demo' ? 2 : 1;
          const p = Math.min(end, a.progress + dt / dur);
          if (p >= end) {
            if (a.kind === 'remove' && a.stepId) return get().commitRemoval(a.stepId);
            if (a.kind === 'install') return get().commitInstall(a.partIds);
            return set({ anim: null });
          }
          set({ anim: { ...a, progress: p } });
        },

        // ───────── HISTÓRICO ─────────
        undo: () => {
          const s = get();
          const last = s.past[s.past.length - 1];
          if (!last) return s.toast('Nada para desfazer.', 'info');
          set({
            parts: last.parts, disIdx: last.disIdx, asmIdx: last.asmIdx, anim: null,
            past: s.past.slice(0, -1),
            future: [...s.future, { parts: clone(s.parts), disIdx: s.disIdx, asmIdx: s.asmIdx, label: last.label }],
            log: [...s.log, { t: Date.now(), text: `Desfeito: ${last.label}` }],
          });
        },
        redo: () => {
          const s = get();
          const nxt = s.future[s.future.length - 1];
          if (!nxt) return s.toast('Nada para refazer.', 'info');
          set({
            parts: nxt.parts, disIdx: nxt.disIdx, asmIdx: nxt.asmIdx, anim: null,
            future: s.future.slice(0, -1),
            past: [...s.past, { parts: clone(s.parts), disIdx: s.disIdx, asmIdx: s.asmIdx, label: nxt.label }],
            log: [...s.log, { t: Date.now(), text: `Refeito: ${nxt.label}` }],
          });
        },
        importProject: (data) => {
          const base = initialParts();
          const parts = { ...base };
          for (const k of Object.keys(base)) if (data.parts?.[k]) parts[k] = { ...base[k], ...data.parts[k] };
          commit('Projeto importado', () => ({
            parts, disIdx: data.disIdx ?? 0, asmIdx: data.asmIdx ?? 0, log: data.log ?? [], anim: null,
          }));
        },
      };
    },
    {
      name: 'caster400-3bi-simulador-v1',
      storage: createJSONStorage(() => localStorage),
      // v2 = adaptação Caster 200 → 400: posições e etapas mudaram. Preserva apenas observações e conservação.
      version: 2,
      migrate: (persisted, version) => {
        const p = (persisted ?? {}) as Partial<ReelState>;
        if (version >= 2) return p as ReelState;
        const keep: Record<string, Partial<PartState>> = {};
        for (const [k, v] of Object.entries(p.parts ?? {})) keep[k] = { notes: v.notes, conservation: v.conservation };
        return {
          ...p, parts: keep as ReelState['parts'], disIdx: 0, asmIdx: 0,
          log: [...(p.log ?? []), { t: Date.now(), text: 'Modelo atualizado (adaptação Caster 200 → 400): poses e etapas reiniciadas; observações preservadas.' }],
        } as ReelState;
      },
      partialize: (s) => ({
        parts: s.parts, log: s.log.slice(-300), disIdx: s.disIdx, asmIdx: s.asmIdx, explode: s.explode,
        shellTransparent: s.shellTransparent, showTarget: s.showTarget, nudgeStep: s.nudgeStep, mode: s.mode === 'bancada' || s.mode === 'registro' ? 'livre' : s.mode,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ReelState>;
        const parts = initialParts();
        if (p.parts) for (const k of Object.keys(parts)) if (p.parts[k]) parts[k] = { ...parts[k], ...p.parts[k] };
        return { ...current, ...p, parts };
      },
    },
  ),
);

export const partName = name;

/** Status de montagem exibido para uma peça. */
export type InstallStatus = 'nao-instalada' | 'posicionando' | 'alinhada' | 'invertida' | 'instalada' | 'verificacao';
export function installStatus(id: string, st: PartState): InstallStatus {
  if (st.installed) return st.needsCheck ? 'verificacao' : 'instalada';
  const a = alignment(PART_MAP[id], st);
  if (a.inverted && a.dist < 2.5) return 'invertida';
  if (a.dist <= SNAP_DIST && a.angleDeg <= SNAP_ANGLE) return 'alinhada';
  if (a.dist < 2.5) return 'posicionando';
  return 'nao-instalada';
}
export const INSTALL_LABEL: Record<InstallStatus, string> = {
  'nao-instalada': 'Não instalada',
  posicionando: 'Em posicionamento',
  alinhada: 'Alinhada',
  invertida: 'Invertida / desalinhada',
  instalada: 'Instalada',
  verificacao: 'Verificação necessária',
};
export const INSTALL_COLOR: Record<InstallStatus, string> = {
  'nao-instalada': '#8a929c',
  posicionando: '#e0aa2a',
  alinhada: '#3fbfd9',
  invertida: '#e0533f',
  instalada: '#3fbf6a',
  verificacao: '#c77dff',
};

/** Pose efetivamente exibida (considera animação e vista explodida). Usada pela cena 3D a cada quadro. */
export function displayedPose(s: ReelState, id: string): { position: Vec3; quaternion: Quat } {
  const d = PART_MAP[id];
  const st = s.parts[id];
  const a = s.anim;
  if (a && a.partIds.includes(id)) {
    if (a.kind === 'remove') return removalPose(d, a.progress);
    if (a.kind === 'demo') return removalPose(d, a.progress <= 1 ? a.progress : 2 - a.progress);
    if (a.kind === 'install' && a.from?.[id]) return lerpPose(a.from[id], { position: d.home.position, quaternion: homeQuat(d) }, a.progress);
  }
  if (st.installed && s.explode > 0) {
    const e = d.explode;
    return {
      position: [st.position[0] + e[0] * s.explode, st.position[1] + e[1] * s.explode, st.position[2] + e[2] * s.explode],
      quaternion: st.quaternion,
    };
  }
  return { position: st.position, quaternion: st.quaternion };
}
