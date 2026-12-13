import { createContext, useContext } from 'react';
import * as THREE from 'three';

export type Preset =
  | 'blue' | 'chrome' | 'aluminum' | 'gold' | 'brass' | 'rubber' | 'plastic' | 'line' | 'steel'
  | 'darkSteel' | 'fiber' | 'silverPlate' | 'white' | 'provisional' | 'nylon' | 'cream';

const PRESETS: Record<Preset, THREE.MeshStandardMaterialParameters> = {
  blue: { color: '#1d47c4', metalness: 0.75, roughness: 0.32 },
  chrome: { color: '#e3e7eb', metalness: 1, roughness: 0.12 },
  aluminum: { color: '#c3c8ce', metalness: 0.9, roughness: 0.35 },
  silverPlate: { color: '#b8bdc3', metalness: 0.85, roughness: 0.3 },
  gold: { color: '#d2a93c', metalness: 1, roughness: 0.28 },
  brass: { color: '#c19434', metalness: 0.95, roughness: 0.32 },
  rubber: { color: '#17191c', metalness: 0, roughness: 0.85 },
  plastic: { color: '#1f2226', metalness: 0.1, roughness: 0.45 },
  line: { color: '#78868a', metalness: 0.15, roughness: 0.65 },
  steel: { color: '#a4aab1', metalness: 0.9, roughness: 0.28 },
  darkSteel: { color: '#5d636a', metalness: 0.85, roughness: 0.4 },
  fiber: { color: '#3a2c24', metalness: 0, roughness: 0.9 },
  white: { color: '#e8e8e8', metalness: 0, roughness: 0.6 },
  provisional: { color: '#8f6bd6', metalness: 0.3, roughness: 0.5 },
  nylon: { color: '#efeee8', metalness: 0, roughness: 0.55 },
  cream: { color: '#e6d9aa', metalness: 0, roughness: 0.8 },
};

export interface MatOptions {
  highlight: 'none' | 'hover' | 'selected' | 'bearing' | 'target';
  opacity: number;
  confColor: string | null;
  ghost: null | 'target' | 'original';
}

/** Conjunto de materiais exclusivo de UMA peça: permite destacar/transparecer sem afetar as outras. */
export class PartMaterialSet {
  cache = new Map<string, THREE.Material>();
  opts: MatOptions = { highlight: 'none', opacity: 1, confColor: null, ghost: null };
  private ghostMat: THREE.MeshBasicMaterial | null = null;

  get(preset: Preset, extra?: { map?: THREE.Texture; side?: THREE.Side }): THREE.Material {
    if (this.opts.ghost) return this.ghost();
    const key = preset + (extra?.map ? ':' + extra.map.uuid : '') + (extra?.side ?? '');
    let m = this.cache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ ...PRESETS[preset], map: extra?.map ?? null, side: extra?.side ?? THREE.FrontSide });
      m.userData.baseColor = (m as THREE.MeshStandardMaterial).color.clone();
      this.cache.set(key, m);
      this.applyTo(m);
    }
    return m;
  }

  /** Adota um material externo (GLB), clonado, para receber os mesmos efeitos. */
  adopt(mat: THREE.Material): THREE.Material {
    if (this.opts.ghost) return this.ghost();
    const key = 'glb:' + mat.uuid;
    let m = this.cache.get(key);
    if (!m) {
      m = mat.clone();
      if ((m as THREE.MeshStandardMaterial).color) m.userData.baseColor = (m as THREE.MeshStandardMaterial).color.clone();
      this.cache.set(key, m);
      this.applyTo(m);
    }
    return m;
  }

  private ghost() {
    if (!this.ghostMat) {
      const original = this.opts.ghost === 'original';
      this.ghostMat = new THREE.MeshBasicMaterial({
        color: original ? '#3fbf6a' : '#39d0ff', wireframe: true, transparent: true, opacity: original ? 0.18 : 0.45, depthWrite: false,
      });
    }
    return this.ghostMat;
  }

  update(o: MatOptions) {
    this.opts = o;
    this.cache.forEach((m) => this.applyTo(m));
  }

  private applyTo(m: THREE.Material) {
    const sm = m as THREE.MeshStandardMaterial;
    const o = this.opts;
    if (sm.color && m.userData.baseColor) sm.color.copy(o.confColor ? new THREE.Color(o.confColor) : m.userData.baseColor);
    if (sm.emissive) {
      const em = { none: '#000000', hover: '#1b3a4a', selected: '#0a7fb0', bearing: '#c05a00', target: '#0a7fb0' }[o.highlight];
      sm.emissive.set(em);
      sm.emissiveIntensity = o.highlight === 'selected' ? 0.9 : o.highlight === 'bearing' ? 0.8 : 0.6;
    }
    const transparent = o.opacity < 1;
    if (m.transparent !== transparent) m.needsUpdate = true;
    m.transparent = transparent;
    m.opacity = o.opacity;
    m.depthWrite = !transparent;
  }

  dispose() {
    this.cache.forEach((m) => m.dispose());
    this.ghostMat?.dispose();
  }
}

export const MatContext = createContext<PartMaterialSet | null>(null);
export function useMat() {
  const set = useContext(MatContext);
  if (!set) throw new Error('useMat fora de MatContext');
  return set;
}

/** Textura de texto gerada localmente (sem fontes externas). */
const texCache = new Map<string, THREE.CanvasTexture>();
export function textTexture(text: string, opts: { w?: number; h?: number; color?: string; bg?: string; font?: string; italic?: boolean } = {}) {
  const key = JSON.stringify([text, opts]);
  const hit = texCache.get(key);
  if (hit) return hit;
  const w = opts.w ?? 512, h = opts.h ?? 128;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = opts.color ?? '#e6e6e6';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const lines = text.split('\n');
  const size = Math.floor((h / lines.length) * 0.62);
  g.font = `${opts.italic ? 'italic ' : ''}bold ${size}px ${opts.font ?? 'Arial, sans-serif'}`;
  lines.forEach((l, i) => g.fillText(l, w / 2, (h / lines.length) * (i + 0.5)));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}
