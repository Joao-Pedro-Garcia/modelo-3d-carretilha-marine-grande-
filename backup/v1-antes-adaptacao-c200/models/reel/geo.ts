import * as THREE from 'three';

/**
 * Utilitários de geometria procedural. Todas as peças rotacionais são geradas com o eixo ao longo de X
 * (eixo do carretel), centradas na origem local.
 */
const cache = new Map<string, THREE.BufferGeometry>();
export function memo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = cache.get(key) as T | undefined;
  if (!g) { g = make(); cache.set(key, g); }
  return g;
}

/** Cilindro com eixo X. */
export function cylX(r: number, len: number, seg = 32, rTop?: number) {
  return memo(`cylX:${r}:${len}:${seg}:${rTop}`, () => new THREE.CylinderGeometry(rTop ?? r, r, len, seg).rotateZ(-Math.PI / 2));
}
export function cylY(r: number, len: number, seg = 32) {
  return memo(`cylY:${r}:${len}:${seg}`, () => new THREE.CylinderGeometry(r, r, len, seg));
}

/** Extrusão de um contorno 2D ao longo de X. Contorno: (u, v) → (Y = v, Z = -u). */
export function extrudeX(key: string, shape: THREE.Shape, depth: number, bevel = 0) {
  return memo(`ex:${key}:${depth}:${bevel}`, () => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24,
    });
    g.translate(0, 0, -depth / 2);
    g.rotateY(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

/** Contorno de engrenagem (dentes trapezoidais) com furo central. */
export function gearShape(teeth: number, rRoot: number, rTip: number, hole: number) {
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts: [number, number][] = [
      [rRoot, a], [rTip, a + step * 0.2], [rTip, a + step * 0.45], [rRoot, a + step * 0.65],
    ];
    pts.forEach(([r, ang], j) => {
      const x = r * Math.cos(ang), y = r * Math.sin(ang);
      if (i === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y);
    });
  }
  s.closePath();
  if (hole > 0) {
    const h = new THREE.Path();
    h.absarc(0, 0, hole, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  return s;
}

export function gearX(teeth: number, rRoot: number, rTip: number, hole: number, thick: number) {
  return extrudeX(`gear:${teeth}:${rRoot}:${rTip}:${hole}`, gearShape(teeth, rRoot, rTip, hole), thick);
}

/** Cilindro serrilhado (knurled) com eixo X. */
export function knurledX(r: number, len: number, ridges = 40, hole = 0) {
  return gearX(ridges, r * 0.95, r, hole, len);
}

/** Contorno polar genérico r(θ). */
export function polarShape(fn: (a: number) => number, n = 180, hole = 0) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = fn(a);
    if (i === 0) s.moveTo(r * Math.cos(a), r * Math.sin(a)); else s.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  if (hole > 0) {
    const h = new THREE.Path();
    h.absarc(0, 0, hole, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  return s;
}

/** Anel/setor circular no plano YZ (ângulo medido de +Z para +Y, graus). */
export function arcSectorShape(rIn: number, rOut: number, a0: number, a1: number, n = 48) {
  const s = new THREE.Shape();
  const P = (r: number, deg: number): [number, number] => {
    const a = (deg * Math.PI) / 180;
    const Z = r * Math.cos(a), Y = r * Math.sin(a);
    return [-Z, Y]; // (u, v) → Y = v, Z = -u
  };
  for (let i = 0; i <= n; i++) { const [u, v] = P(rOut, a0 + ((a1 - a0) * i) / n); if (i === 0) s.moveTo(u, v); else s.lineTo(u, v); }
  for (let i = n; i >= 0; i--) { const [u, v] = P(rIn, a0 + ((a1 - a0) * i) / n); s.lineTo(u, v); }
  s.closePath();
  return s;
}

/** Torneamento (lathe) com eixo X. Perfil: [raio, x]. */
export function latheX(key: string, profile: [number, number][], seg = 64) {
  return memo(`lathe:${key}`, () => {
    const pts = profile.map(([r, x]) => new THREE.Vector2(r, x));
    const g = new THREE.LatheGeometry(pts, seg);
    g.rotateZ(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

/** Anel (tubo curto) com eixo X entre x0 e x1. */
export function ringX(rIn: number, rOut: number, x0: number, x1: number, seg = 64) {
  return latheX(`ring:${rIn}:${rOut}:${x0}:${x1}`, [[rIn, x0], [rOut, x0], [rOut, x1], [rIn, x1], [rIn, x0]], seg);
}

export function tubeAlong(key: string, pts: THREE.Vector3[], r: number, seg = 64) {
  return memo(`tube:${key}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 10, false));
}

/** Rosca cruzada do sem-fim (duas hélices opostas). */
export function crossHelix(len: number, r: number, pitch: number, wire: number, dir: 1 | -1) {
  return memo(`helix:${len}:${r}:${pitch}:${dir}`, () => {
    const pts: THREE.Vector3[] = [];
    const turns = len / pitch;
    const n = Math.ceil(turns * 24);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = dir * t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(-len / 2 + t * len, r * Math.cos(a), r * Math.sin(a)));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, wire, 6, false);
  });
}
