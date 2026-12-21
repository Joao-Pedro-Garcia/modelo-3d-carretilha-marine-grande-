"""Carretilha Marine Sports Caster 400 3BI, peca por peca, fiel ao video.

    python3 blender/texturas.py            # uma vez: etiquetas
    blender -b --factory-startup -P blender/carretilha_caster400.py -- --out blender/carretilha_caster400.blend

De onde vem cada forma: as descricoes das pecas tiradas do video "Montando uma Carretilha
Marine Sports Caster 400-3bi" (https://youtu.be/Ejav1F5xTLA), as mesmas da pagina interativa
(PECAS.md). As medidas sao em milimetros; o objeto raiz tem escala 0,001, entao o GLB sai em
metros, no tamanho real. Medidas que o video nao mostra com regua sao estimadas (MEDIDAS.md).

Coordenadas: as pecas sao descritas no sistema da pagina (U = 10 mm, X = eixo do carretel com
+X no lado da manivela, Y para cima, Z para tras) e convertidas para o Blender (X, Y para a
frente, Z para cima) em conv(). Cada objeto tem o nome exato do passo no PECAS.md e a origem no
ponto em que a pagina gira a peca (o eixo do parafuso, por exemplo).
"""
import bpy
import bmesh
import math
import os
import sys
from mathutils import Matrix, Vector, Euler

PI = math.pi
U = 10.0                                   # 1 unidade da pagina = 10 mm
HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "texturas")
CONV = Matrix(((U, 0, 0, 0), (0, 0, -U, 0), (0, U, 0, 0), (0, 0, 0, 1)))   # pagina -> Blender (mm)

# medidas que dependem de escolha (as demais estao nas formas abaixo)
MANIVELA_MEIA = 4.4    # metade da distancia entre manoplas: 88 mm, como descrito no video

# ------------------------------------------------------------------ materiais
def srgb(h):
    c = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


MATS = {}


def material(key):
    if key in MATS:
        return MATS[key]
    spec = {
        "blue": ("Alumínio anodizado azul", 0x1d55e0, 0.85, 0.28, 0.7),
        "chrome": ("Cromado", 0xdde2e8, 1.0, 0.14, 0),
        "steel": ("Aço", 0xa3abb5, 1.0, 0.32, 0),
        "brass": ("Latão", 0xd2a84e, 1.0, 0.26, 0),
        "copper": ("Cobre", 0xc77b45, 1.0, 0.30, 0),
        "gold": ("Alumínio dourado do carretel", 0xe4bb5c, 0.95, 0.22, 0.5),
        "white": ("Plástico branco", 0xf1efe8, 0.0, 0.45, 0),
        "black": ("Plástico preto fosco", 0x0b0c0e, 0.0, 0.55, 0),
        "blackGloss": ("Plástico preto brilhante", 0x0c0d0f, 0.2, 0.30, 0.8),
        "carbon": ("Fibra de carbono", 0x2b2e33, 0.3, 0.50, 0),
        "line": ("Linha verde", 0x6f8f2c, 0.0, 0.85, 0),
        "worm": ("Aço do sem-fim", 0xb8bec6, 0.9, 0.30, 0),
        "labelR": ("Etiqueta direita", 0xffffff, 0.7, 0.30, 0.7, "etiqueta_direita.png"),
        "labelL": ("Etiqueta esquerda", 0xffffff, 0.7, 0.30, 0.7, "etiqueta_esquerda.png"),
        "med": ("Medalhão MS", 0xffffff, 0.6, 0.30, 0, "medalhao.png"),
        "hood": ("Capa do apoio de polegar", 0xffffff, 0.0, 0.60, 0, "apoio_polegar.png"),
    }[key]
    name, col, metal, rough, coat = spec[:5]
    m = bpy.data.materials.new(name)
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(col), 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.2
    if len(spec) > 5:
        img = bpy.data.images.load(os.path.join(TEX, spec[5]))
        tn = m.node_tree.nodes.new("ShaderNodeTexImage")
        tn.image = img
        m.node_tree.links.new(tn.outputs["Color"], b.inputs["Base Color"])
    m.diffuse_color = (*srgb(col), 1)
    MATS[key] = m
    return m


# ------------------------------------------------------------------ geometria (espaco da pagina)
def to_mesh(bm, name="g"):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me


def rev(profile, seg=48):
    """Revolve [(axial, raio)] em volta do eixo X."""
    bm = bmesh.new()
    vs = [bm.verts.new((a, 0.0, r)) for a, r in profile]
    es = [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs)) if vs[i] is not vs[(i + 1) % len(vs)]]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(1, 0, 0), angle=2 * PI, steps=seg, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=1e-6)
    bmesh.ops.delete(bm, geom=[e for e in bm.edges if not e.link_faces], context="EDGES")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return to_mesh(bm)


def xform(me, m):
    me.transform(m)
    return me


ROT_X_TO_Y = Matrix.Rotation(PI / 2, 4, "Z")     # leva o eixo X para o eixo Y


def lath_geo(pts, dir_=1, seg=72):
    """three.LatheGeometry(pts=[raio, altura]) girada para o eixo X (dir 1) ou -X (dir -1)."""
    return rev([(dir_ * h, r) for r, h in pts], seg)


def lathY_geo(pts, seg=40):
    return xform(rev([(h, r) for r, h in pts], seg), ROT_X_TO_Y)


def cyl_geo(r, length, seg=48, r_top=None):
    rt = r if r_top is None else r_top
    return rev([(-length / 2, 0), (-length / 2, r), (length / 2, rt), (length / 2, 0)], seg)


def cylY_geo(r, length, seg=32, r_top=None):
    return xform(cyl_geo(r, length, seg, r_top), ROT_X_TO_Y)


def box_geo(sx, sy, sz):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    return to_mesh(bm)


def torus_geo(R, t, rs, ts, arc=2 * PI):
    bm = bmesh.new()
    closed = arc >= 2 * PI - 1e-6
    nu = ts if closed else ts + 1
    rows = []
    for i in range(nu):
        u = arc * i / ts
        ring = []
        for j in range(rs):
            v = 2 * PI * j / rs
            ring.append(bm.verts.new(((R + t * math.cos(v)) * math.cos(u), (R + t * math.cos(v)) * math.sin(u), t * math.sin(v))))
        rows.append(ring)
    for i in range(ts if closed else ts):
        a, b = rows[i], rows[(i + 1) % nu]
        for j in range(rs):
            bm.faces.new((a[j], a[(j + 1) % rs], b[(j + 1) % rs], b[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return to_mesh(bm)


def curve_mesh(cu):
    ob = bpy.data.objects.new("tmp", cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    return me


def spring_geo(r, length, n, wire):
    cu = bpy.data.curves.new("mola", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = wire
    cu.bevel_resolution = 2
    sp = cu.splines.new("POLY")
    k = n * 24
    sp.points.add(k)
    for i in range(k + 1):
        t = i / k
        a = t * n * 2 * PI
        sp.points[i].co = (t * length - length / 2, r * math.cos(a), r * math.sin(a), 1)
    cu.use_fill_caps = True
    return curve_mesh(cu)


class Shape:
    """Mesmo comportamento de THREE.Shape / THREE.Path (moveTo, lineTo, absarc, quadraticCurveTo)."""

    def __init__(self):
        self.pts, self.holes = [], []

    def moveTo(self, x, y):
        self.pts.append((x, y))
        return self

    def lineTo(self, x, y):
        self.pts.append((x, y))
        return self

    def absarc(self, x, y, r, a0, a1, cw=False):
        d = a1 - a0
        same = abs(d) < 1e-9
        while d < 0:
            d += 2 * PI
        while d > 2 * PI:
            d -= 2 * PI
        if d < 1e-9:
            d = 0 if same else 2 * PI
        if cw and not same:
            d = -2 * PI if d == 2 * PI else d - 2 * PI
        n = max(4, int(abs(d) / (2 * PI) * 64))
        for i in range(n + 1):
            a = a0 + d * i / n
            self.pts.append((x + r * math.cos(a), y + r * math.sin(a)))
        return self

    def quadraticCurveTo(self, cx, cy, x, y):
        x0, y0 = self.pts[-1]
        for i in range(1, 13):
            t = i / 12
            self.pts.append(((1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x,
                             (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y))
        return self

    def closePath(self):
        return self

    def clean(self, pts=None):
        pts = self.pts if pts is None else pts
        out = []
        for p in pts:
            if not out or math.dist(p, out[-1]) > 1e-6:
                out.append(p)
        if len(out) > 2 and math.dist(out[0], out[-1]) < 1e-6:
            out.pop()
        return out


def circ(r):
    return Shape().absarc(0, 0, r, 0, 2 * PI)


def hole(s, r, x=0, y=0):
    h = Shape().absarc(x, y, r, 0, 2 * PI, True)
    s.holes.append(h)
    return s


def ext_geo(shape, length, bevel=0.0):
    """three.ExtrudeGeometry centrada e girada como ext() da pagina: forma (sx, sy) -> (x=prof., y=sy, z=-sx)."""
    cu = bpy.data.curves.new("ext", "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = length / 2
    if bevel:
        cu.bevel_depth = bevel
        cu.bevel_resolution = 2
    for pts in [shape.clean()] + [h.clean() for h in shape.holes]:
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for i, (x, y) in enumerate(pts):
            sp.points[i].co = (x, y, 0, 1)
        sp.use_cyclic_u = True
    me = curve_mesh(cu)
    # (sx, sy, e) -> (e, sy, -sx)
    me.transform(Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 0, 1))))
    return me


def gear_shape(r, n, depth, saw):
    s = Shape()
    st = 2 * PI / n
    rr = r - depth
    for k in range(n):
        a = k * st
        pts = [(rr, a), (r, a + 0.85 * st), (rr, a + 0.9 * st)] if saw else \
              [(rr, a), (r, a + 0.22 * st), (r, a + 0.5 * st), (rr, a + 0.72 * st)]
        for i, (R, A) in enumerate(pts):
            x, y = R * math.cos(A), R * math.sin(A)
            (s.moveTo if k == 0 and i == 0 else s.lineTo)(x, y)
    return s


def dpts(r, flat, n=48):
    return [(max(-flat, min(flat, r * math.cos(i / n * 2 * PI))), r * math.sin(i / n * 2 * PI)) for i in range(n)]


def d_shape(r, flat):
    s = Shape()
    s.pts = dpts(r, flat)
    return s


def d_hole(s, r, flat):
    h = Shape()
    h.pts = list(reversed(dpts(r, flat)))
    s.holes.append(h)
    return s


def round_tri(R, t=0.2):
    v = [(R * math.cos(PI / 2 + i * 2 * PI / 3), R * math.sin(PI / 2 + i * 2 * PI / 3)) for i in range(3)]
    L = lambda a, b, u: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
    s = Shape().moveTo(*L(v[0], v[1], t))
    for i in range(3):
        a, b, p = v[(i + 1) % 3], v[(i + 2) % 3], v[i]
        s.lineTo(*L(p, a, 1 - t))
        s.quadraticCurveTo(a[0], a[1], *L(a, b, t))
    return s


def sector(r1, r2, a0, a1):
    return Shape().absarc(0, 0, r2, a0, a1, False).absarc(0, 0, r1, a1, a0, True)


def hexs(r):
    s = Shape()
    for k in range(6):
        a = k * PI / 3 + PI / 6
        (s.lineTo if k else s.moveTo)(r * math.cos(a), r * math.sin(a))
    return s


def disc_uv_geo(r, seg=72, facing=1):
    """three.CircleGeometry(r).rotateY(+-PI/2), com UV plana, virada para +X (facing 1) ou -X."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    c = bm.verts.new((0, 0, 0))
    ring = [bm.verts.new((0, 0, 0)) for _ in range(seg)]
    loc = []
    for i, v in enumerate(ring):
        a = 2 * PI * i / seg
        x, y = r * math.cos(a), r * math.sin(a)
        # rotateY(PI/2): (x,y,0) -> (0,y,-x); rotateY(-PI/2): (x,y,0) -> (0,y,x)
        v.co = (0, y, -x if facing > 0 else x)
        loc.append((0.5 + x / (2 * r), 0.5 + y / (2 * r)))
    for i in range(seg):
        j = (i + 1) % seg
        f = bm.faces.new((c, ring[i], ring[j]) if facing > 0 else (c, ring[j], ring[i]))
        for l in f.loops:
            l[uv].uv = (0.5, 0.5) if l.vert is c else loc[ring.index(l.vert)]
    return to_mesh(bm)


def hood_geo(r, length, seg, th0, thl):
    """three.CylinderGeometry(r,r,len,seg,1,true,th0,thl) com UV, girada para o eixo X (axX)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    rows = []
    for yi, y in enumerate((length / 2, -length / 2)):
        row = []
        for i in range(seg + 1):
            th = th0 + thl * i / seg
            row.append((bm.verts.new((r * math.sin(th), y, r * math.cos(th))), (i / seg, 1 - yi)))
        rows.append(row)
    for i in range(seg):
        a, b, c, d = rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]
        f = bm.faces.new((a[0], b[0], c[0], d[0]))
        for l, (_, t) in zip(f.loops, (a, b, c, d)):
            l[uv].uv = t
    me = to_mesh(bm)
    me.transform(Matrix.Rotation(-PI / 2, 4, "Z"))      # Y -> X
    return me


# ------------------------------------------------------------------ grafo de cena simples (como THREE.Group)
class N:
    def __init__(self, geo=None, mat=None, pos=(0, 0, 0), kids=()):
        self.geo, self.mat = geo, mat
        self.pos = Vector(pos)
        self.rot = Euler((0, 0, 0), "XYZ")
        self.scl = Vector((1, 1, 1))
        self.kids = list(kids)

    def add(self, *k):
        self.kids.extend(k)
        return self

    def matrix(self):
        return Matrix.Translation(self.pos) @ self.rot.to_matrix().to_4x4() @ Matrix.Diagonal((*self.scl, 1))

    def flat(self, parent=Matrix()):
        m = parent @ self.matrix()
        if self.geo is not None:
            yield self.geo, self.mat, m
        for k in self.kids:
            yield from k.flat(m)

    def clone(self):
        c = N(self.geo, self.mat, self.pos, [k.clone() for k in self.kids])
        c.rot = self.rot.copy()
        c.scl = self.scl.copy()
        return c


def mk(geo, mat, x=0, y=0, z=0):
    return N(geo, mat, (x, y, z))


def grp(x, y, z, *kids):
    return N(None, None, (x, y, z), kids)


def cyl(r, length, mat, x=0, y=0, z=0, seg=48, r_top=None):
    return mk(cyl_geo(r, length, seg, r_top), mat, x, y, z)


def cylY(r, length, mat, x=0, y=0, z=0, seg=32):
    return mk(cylY_geo(r, length, seg), mat, x, y, z)


def ext(shape, length, mat, x=0, y=0, z=0, bevel=0):
    return mk(ext_geo(shape, length, bevel), mat, x, y, z)


def ring(ro, ri, length, mat, x=0, y=0, z=0):
    return ext(hole(circ(ro), ri), length, mat, x, y, z)


def gear(r, n, depth, length, mat, hole_r, saw, x=0, y=0, z=0):
    s = gear_shape(r, n, depth, saw)
    if hole_r:
        hole(s, hole_r)
    return ext(s, length, mat, x, y, z)


def knurl(r, length, mat, x=0, y=0, z=0, n=56):
    return gear(r, n, r * 0.05, length, mat, 0, False, x, y, z)


def lath(pts, mat, dir_=1, x=0, y=0, z=0, seg=72):
    return mk(lath_geo(pts, dir_, seg), mat, x, y, z)


def spring(r, length, n, wire, mat, x, y, z):
    return mk(spring_geo(r, length, n, wire), mat, x, y, z)


def box(sx, sy, sz, mat, x=0, y=0, z=0):
    return mk(box_geo(sx, sy, sz), mat, x, y, z)


def round_head(x, y, z, d, r, cross=False):
    g = grp(x, y, z, lath([[0, 0], [r, 0], [r, 0.06], [r * 0.85, r * 0.4], [r * 0.45, r * 0.55], [0, r * 0.58]], "chrome", d, seg=36),
            cyl(r * 0.42, 0.5, "steel", -d * 0.25, 0, 0, 16))
    sl = box(r * 0.5, r * 1.7, r * 0.16, "black", d * r * 0.5, 0, 0)
    g.add(sl)
    if cross:
        s2 = sl.clone()
        s2.rot.x = PI / 2
        g.add(s2)
    return g


def at(r, a):
    return r * math.sin(a), r * math.cos(a)        # -> (y, z)


def sp(y, z):
    return -z, y


DY, DZ = -1.65, 1.05                  # eixo da manivela: ~20 mm abaixo e atras do eixo do carretel
LW, ST = (-1.6, -2.65), (-0.85, -2.95)
PIL = [(2.6, 1.95), (-0.15, 3.25), (-2.45, 2.2), (-3.0, -0.65)]
IDL = (-0.49, -0.81)
COVP = (1.75, 3.9)
GROUPS = {"RS": "Lado direito (manivela)", "F": "Armação", "SP": "Carretel", "LS": "Ponte esquerda"}


# ------------------------------------------------------------------ armacao fixa (base)
def frame():
    g = grp(0, 0, 0)
    for sx in (-1, 1):
        g.add(ring(3.35, 2.98, 0.22, "chrome", sx * 2.38, 0, 0))
        g.add(box(0.22, 1.25, 0.75, "chrome", sx * 2.38, (LW[0] + ST[0]) / 2, (LW[1] + ST[1]) / 2))
    for i, (y, z) in enumerate(PIL):
        g.add(cyl(0.17, 4.76, "chrome", 0, y, z, 24))
        if i < 3:
            g.add(cyl(0.08, 7.0, "steel", 0, y, z, 12))
    g.add(cyl(0.11, 4.76, "chrome", 0, *ST, 20))
    s = Shape()
    pts = [(-3.2 + 6.4 * i / 24, -4.38 + 0.018 * (-3.2 + 6.4 * i / 24) ** 2) for i in range(25)]
    for i, (z, y) in enumerate(pts):
        (s.lineTo if i else s.moveTo)(*sp(y, z))
    for z, y in reversed(pts):
        s.lineTo(*sp(y + 0.15, z))
    g.add(ext(s, 1.35, "chrome", 0, 0, 0, 0.03))
    g.add(box(0.9, 1.75, 0.45, "chrome", 0, -3.35, 2.0), box(0.9, 1.25, 0.45, "chrome", 0, -3.65, -0.65))
    return g


# ------------------------------------------------------------------ pecas, na ordem do video
PARTS = []


def part(t, n, g, build):
    PARTS.append((t, n, g, build))


def _placa_direita():
    g = grp(2.68, 0, 0, cyl(2.8, 0.14, "steel", 0, 0, 0, 72), ring(0.55, 0.2, 0.22, "brass", 0.15, 0, 0), cyl(0.18, 0.85, "steel", 0.45, DY, DZ, 20))
    for a in COVP:
        y, z = at(2.45, a)
        g.add(cyl(0.21, 1.4, "brass", 0.77, y, z, 20))
    y, z = at(1.9, 0.4)
    g.add(cyl(0.12, 0.6, "brass", 0.37, y, z, 16), cyl(0.06, 0.3, "brass", 0.2, -2.1, -0.6, 12))
    return g


part("0:46", "Placa de suporte direita", "RS", _placa_direita)
part("0:51", "Coluna-guia de latão 1", "RS", lambda: cyl(0.13, 1.4, "brass", 3.45, 1.15, -0.1, 20))
part("0:58", "Coluna-guia de latão 2", "RS", lambda: cyl(0.13, 1.4, "brass", 3.45, -1.15, -0.1, 20))
part("1:16", "Parafuso da bucha 1", "RS", lambda: round_head(2.8, 0.42, 0.42, 1, 0.11))
part("1:23", "Parafuso da bucha 2", "RS", lambda: round_head(2.8, -0.42, -0.42, 1, 0.11))
part("1:34", "Arruela de cobre", "RS", lambda: ring(0.15, 0.07, 0.04, "copper", 2.79, -2.1, -0.6))


def _lingueta():
    s = Shape().moveTo(-0.22, -0.18).lineTo(0.22, -0.18).lineTo(0.16, 1.05).quadraticCurveTo(0, 1.22, -0.16, 1.05)
    hole(s, 0.07, 0, 0)
    hole(s, 0.08, 0, 0.85)
    m = ext(s, 0.04, "steel", 2.83, -2.1, -0.6)
    m.rot.x = 0.9
    return m


part("1:39", "Lingueta de retenção", "RS", _lingueta)
part("1:43", "Parafuso da lingueta", "RS", lambda: round_head(2.86, -1.72, -1.15, 1, 0.1))


def _came():
    g = grp(0, 0, 0, ring(0.9, 0.62, 0.06, "steel", 2.88, 0, 0), box(0.06, 1.7, 0.35, "steel", 2.88, 1.35, 1.2))
    g.add(box(1.4, 0.07, 0.3, "steel", 2.2, 1.6, 2.7))
    g.add(ext(sector(2.95, 3.28, 2.5, 2.92), 2.7, "blackGloss", 0.15, 0, 0, 0.04))
    for i in range(-2, 3):
        y, z = at(3.3, 0.45)
        g.add(box(2.3, 0.05, 0.07, "black", 0.15, y + i * 0.1 * math.cos(0.45), z - i * 0.1 * math.sin(0.45)))
    return g


part("1:56", "Came da embreagem e botão do polegar", "RS", _came)
part("2:17", "Eixo de latão da manivela", "RS", lambda: grp(0, DY, DZ, ext(d_shape(0.43, 0.34), 3.85, "brass", 4.675, 0, 0),
                                                            cyl(0.6, 0.12, "brass", 2.84, 0, 0, 32), knurl(0.44, 0.55, "brass", 6.32, 0, 0, 40)))


def _catraca():
    s = gear_shape(1.05, 19, 0.2, True)
    d_hole(s, 0.44, 0.35)
    return ext(s, 0.1, "steel", 2.95, DY, DZ)


part("2:20", "Catraca anti-reverso", "RS", _catraca)
part("2:26", "Arruela pequena do came", "RS", lambda: ring(0.17, 0.07, 0.03, "steel", 2.94, -0.55, -1.15))


def _coroa():
    s = gear_shape(1.5, 60, 0.09, False)
    hole(s, 1.15)
    return grp(3.2, DY, DZ, ext(s, 0.4, "brass"), ring(1.16, 0.45, 0.22, "brass", -0.09, 0, 0))


part("2:47", "Engrenagem principal (coroa)", "RS", _coroa)
part("2:56", "Arruela de fricção de carbono", "RS", lambda: ring(1.1, 0.45, 0.08, "carbon", 3.26, DY, DZ))


def _arruela_chaveada():
    s = circ(1.1)
    d_hole(s, 0.44, 0.35)
    return ext(s, 0.1, "steel", 3.35, DY, DZ, 0.02)


part("2:59", "Arruela de pressão chaveada", "RS", _arruela_chaveada)
part("3:18", "Pinhão", "RS", lambda: grp(3.4, 0, 0, gear(0.46, 12, 0.1, 0.7, "brass", 0.16, False, -0.35, 0, 0),
                                       cyl(0.3, 0.3, "brass", 0.22, 0, 0, 24), cyl(0.42, 0.33, "brass", 0.535, 0, 0, 24)))


def _garfo():
    s = Shape().moveTo(*sp(-1.15, 0.3))
    s.absarc(*sp(-1.15, -0.1), 0.3, PI * 1.5, PI * 0.5, True)
    s.lineTo(*sp(-0.5, -0.4)).lineTo(*sp(0.5, -0.4)).lineTo(*sp(1.15, -0.4))
    s.absarc(*sp(1.15, -0.1), 0.3, PI * 0.5, PI * 1.5, True)
    s.lineTo(*sp(0.45, 0.45)).lineTo(*sp(-0.45, 0.45))
    hole(s, 0.15, *sp(1.15, -0.1))
    hole(s, 0.15, *sp(-1.15, -0.1))
    hole(s, 0.31, 0, 0)
    return ext(s, 0.25, "white", 3.62, 0, 0, 0.03)


part("3:24", "Garfo do pinhão", "RS", _garfo)
part("3:39", "Mola do garfo 1", "RS", lambda: spring(0.2, 0.42, 7, 0.03, "steel", 3.97, -1.15, -0.1))
part("3:44", "Mola do garfo 2", "RS", lambda: spring(0.2, 0.42, 7, 0.03, "steel", 3.97, 1.15, -0.1))
part("3:51", "Colar interno do rolamento", "RS", lambda: grp(3.72, DY, DZ, cyl(0.52, 0.42, "chrome", 0, 0, 0, 32), cyl(0.62, 0.1, "chrome", -0.2, 0, 0, 32)))


def _rolamento():
    g = grp(4.42, DY, DZ, ring(0.75, 0.6, 1.0, "steel"), ring(0.6, 0.5, 0.9, "white"))
    for k in range(12):
        a = k * PI / 6
        g.add(cyl(0.05, 0.86, "chrome", 0, 0.55 * math.sin(a), 0.55 * math.cos(a), 8))
    return g


part("4:29", "Rolamento anti-reverso de roletes", "RS", _rolamento)


def _tampa_direita():
    g = grp(2.65, 0, 0, lath([[3.02, 0], [3.28, 0], [3.3, 0.6], [3.24, 1.2], [3.04, 1.6], [2.7, 1.82], [0, 1.85]], "blue", 1))
    g.add(lath([[0, 0], [1.45, 0], [1.45, 1.6], [1.35, 1.95], [1.05, 2.1], [0, 2.12]], "blue", 1, 0, DY, DZ, 48))
    g.add(cyl(0.85, 0.4, "blue", 2.2, DY, DZ, 40), cyl(0.5, 0.3, "chrome", 1.95, 0, 0, 32))
    g.add(mk(disc_uv_geo(2.6, 72, 1), "labelR", 1.857, 0, 0))
    return g


part("4:38", "Tampa lateral direita", "RS", _tampa_direita)
part("4:43", "Parafuso da tampa 1", "RS", lambda: round_head(4.53, *at(2.45, COVP[0]), 1, 0.22))
part("4:48", "Parafuso da tampa 2", "RS", lambda: round_head(4.53, *at(2.45, COVP[1]), 1, 0.22))

# guia de linha (na armacao)
part("5:06", "Tubo-guia ranhurado", "F", lambda: grp(0, *LW, ring(0.35, 0.27, 4.95, "chrome"), box(4.6, 0.04, 0.2, "black", 0, -0.33, 0)))


def _carro():
    g = grp(0.4, *LW, mk(lathY_geo([[0, -0.42], [0.48, -0.42], [0.55, -0.1], [0.46, 0.45], [0.3, 1.05], [0.2, 1.5], [0, 1.56]]), "chrome"))
    g.add(mk(torus_geo(0.32, 0.045, 10, 36), "chrome", 0, 1.92, 0), cylY(0.3, 0.38, "chrome", 0, -0.6, 0, 24))
    return g


part("5:12", "Carro do guia de linha", "F", _carro)
part("5:20", "Eixo sem-fim", "F", lambda: grp(0, *LW, cyl(0.2, 5.96, "worm", -0.22, 0, 0, 32), gear(0.6, 18, 0.09, 0.2, "brass", 0.15, False, -3.1, 0, 0)))
part("5:24", "Bucha plástica do sem-fim", "F", lambda: grp(2.62, *LW, cyl(0.24, 0.2, "white", 0, 0, 0, 24), cyl(0.33, 0.05, "white", -0.1, 0, 0, 24)))
part("5:36", "Calço de aço", "F", lambda: ring(0.22, 0.12, 0.03, "steel", 2.75, *LW))
part("5:41", "Calço de latão", "F", lambda: ring(0.22, 0.12, 0.03, "brass", 2.79, *LW))


def _presilha():
    m = mk(torus_geo(0.17, 0.035, 8, 24, PI * 1.5), "steel", 2.85, *LW)
    m.rot = Euler((PI * 0.25, PI / 2, 0), "XYZ")      # rotateY(PI/2) e depois rotateX(PI/4), como na pagina
    m.geo.transform(Matrix.Rotation(PI / 2, 4, "Y"))
    m.geo.transform(Matrix.Rotation(PI * 0.25, 4, "X"))
    m.rot = Euler((0, 0, 0))
    return m


part("5:48", "Presilha E", "F", _presilha)


def _apoio():
    th = math.atan2(-0.85, 0.52)
    return mk(hood_geo(3.46, 4.5, 48, th - 0.45, 0.9), "hood")


part("6:00", "Apoio de polegar", "F", _apoio)


def _tampa_pino():
    dome = mk(lathY_geo([[0, 0]] + [[0.38 * math.sin(a), 0.38 * math.cos(a)] for a in [PI / 2 + i * PI / 24 for i in range(13)]], 24), "chrome", 0, -0.2, 0)
    dome.scl = Vector((1, 0.5, 1))
    return grp(0.4, LW[0] - 0.96, LW[1], cylY(0.38, 0.42, "chrome", 0, 0, 0, 32), dome, box(0.5, 0.05, 0.07, "black", 0, -0.39, 0))


part("6:11", "Tampa do pino-guia", "F", _tampa_pino)
part("6:34", "Parafuso recartilhado 1", "RS", lambda: grp(3.0, *PIL[0], knurl(0.32, 0.5, "chrome"), box(0.05, 0.45, 0.06, "black", 0.25, 0, 0), cyl(0.09, 0.5, "steel", -0.45, 0, 0, 12)))
part("6:38", "Parafuso recartilhado 2", "RS", lambda: grp(3.0, *PIL[2], knurl(0.32, 0.5, "chrome"), box(0.05, 0.45, 0.06, "black", 0.25, 0, 0), cyl(0.09, 0.5, "steel", -0.45, 0, 0, 12)))


def _carretel():
    g = grp(0, 0, 0)
    g.add(lath([[0.13, -1.72], [1.9, -1.72], [2.15, -1.66], [2.18, -1.58], [2.12, -1.52], [1.05, -1.45], [0.95, -1.3], [0.95, 1.3], [1.05, 1.45],
                [2.12, 1.52], [2.18, 1.58], [2.15, 1.66], [1.9, 1.72], [0.13, 1.72]], "gold", 1))
    g.add(cyl(1.85, 2.88, "line", 0, 0, 0, 64), cyl(0.15, 5.6, "steel", 0.15, 0, 0, 16))
    g.add(gear(0.5, 13, 0.08, 0.2, "white", 0.15, False, -1.88, 0, 0), cyl(0.3, 0.14, "white", -2.1, 0, 0, 24), cylY(0.045, 1.5, "steel", -2.12, 0, 0, 10))
    return g


part("6:50", "Carretel com linha", "SP", _carretel)
part("6:52", "Sapata de freio 1", "SP", lambda: cylY(0.1, 0.25, "white", -2.12, 0.62, 0, 16))
part("6:55", "Sapata de freio 2", "SP", lambda: cylY(0.1, 0.25, "white", -2.12, -0.62, 0, 16))


def _placa_esquerda():
    s = sector(1.25, 2.55, 0.15, PI - 0.15)
    hole(s, 0.12, 2.2 * math.cos(0.4), 2.2 * math.sin(0.4))
    hole(s, 0.12, -2.2 * math.cos(0.4), 2.2 * math.sin(0.4))
    return grp(-2.6, 0, 0, ext(s, 0.06, "steel"), box(0.06, 0.55, 0.22, "steel", -0.05, 1.55, 0))


part("7:04", "Placa esquerda com trava de clique", "F", _placa_esquerda)


def _mola_clique():
    m = spring(0.09, 0.25, 2, 0.018, "steel", -2.68, 1.95, 0.3)
    m.rot.y = PI / 2
    return grp(0, 0, 0, m, box(0.03, 0.03, 0.6, "steel", -2.68, 1.95, 0.0))


part("7:08", "Mola do clique", "F", _mola_clique)
part("7:37", "Espaçador preto 1", "F", lambda: cyl(0.3, 0.86, "black", -2.95, *PIL[0], 24))
part("7:40", "Espaçador preto 2", "F", lambda: cyl(0.3, 0.86, "black", -2.95, *PIL[2], 24))


def _ponte():
    s = round_tri(2.45, 0.22)
    for i in range(3):
        a = PI / 2 + i * 2 * PI / 3
        hole(s, 0.14, 1.85 * math.cos(a), 1.85 * math.sin(a))
    hole(s, 0.3)
    return grp(-3.45, 0, 0, ext(s, 0.13, "steel", 0, 0, 0, 0.03), cyl(0.6, 0.3, "brass", -0.18, 0, 0, 32),
               ring(0.3, 0.15, 0.32, "steel", -0.18, 0, 0), cyl(0.07, 0.6, "steel", 0.35, *IDL, 12))


part("7:44", "Ponte triangular esquerda", "LS", _ponte)
part("7:46", "Engrenagem branca intermediária", "LS", lambda: grp(0, *IDL, gear(1.5, 50, 0.07, 0.14, "white", 0.08, False, -3.1, 0, 0),
                                                                    gear(0.45, 13, 0.08, 1.28, "white", 0.08, False, -2.39, 0, 0)))


def _alavanca():
    s = Shape().moveTo(0, -0.13).lineTo(1.6, -0.11).lineTo(1.75, -0.25).lineTo(2.05, -0.05).lineTo(1.85, 0.13).lineTo(0, 0.13)
    s.absarc(0, 0, 0.13, PI / 2, PI * 1.5, False)
    hole(s, 0.06, 0, 0)
    m = ext(s, 0.05, "steel", -3.32, 0.55, 0.7)
    m.rot.x = -0.9
    return m


part("7:48", "Alavanca de desengate", "LS", _alavanca)


def _tampa_esquerda():
    g = grp(-2.65, 0, 0, lath([[3.02, 0], [3.28, 0], [3.3, 0.45], [3.2, 0.95], [2.95, 1.22], [2.35, 1.33], [2.2, 1.28], [0, 1.28]], "blue", -1))
    g.add(mk(disc_uv_geo(2.2, 72, -1), "labelL", -1.287, 0, 0))
    for a in (0.5, 2.6, 4.7):
        y, z = at(3.0, a)
        g.add(cyl(0.42, 0.95, "blue", -0.62, y, z, 24))
    g.add(box(0.4, 0.1, 1.2, "black", -1.1, 3.06, 0))
    g.add(box(0.32, 0.2, 0.5, "blackGloss", -1.1, 3.14, 0.2))
    for i in range(-2, 3):
        g.add(box(0.34, 0.05, 0.04, "black", -1.1, 3.25, 0.2 + i * 0.09))
    return g


part("8:48", "Tampa lateral esquerda", "F", _tampa_esquerda)
part("8:54", "Parafuso da tampa esquerda 1", "F", lambda: round_head(-3.76, *at(3.0, 0.5), -1, 0.24, True))
part("9:04", "Parafuso da tampa esquerda 2", "F", lambda: round_head(-3.76, *at(3.0, 2.6), -1, 0.24, True))
part("9:08", "Parafuso da tampa esquerda 3", "F", lambda: round_head(-3.76, *at(3.0, 4.7), -1, 0.24, True))

# freio, estrela e manivela
part("9:19", "Arruela de freio 1", "RS", lambda: ring(0.68, 0.44, 0.05, "steel", 5.07, DY, DZ))
part("9:23", "Arruela de freio 2", "RS", lambda: ring(0.68, 0.44, 0.05, "steel", 5.13, DY, DZ))
part("9:29", "Arruela de mola (curva)", "RS", lambda: lath([[0.44, 0], [0.68, 0.08], [0.68, 0.12], [0.44, 0.04]], "steel", 1, 5.17, DY, DZ, 40))


def _estrela():
    s = Shape()
    for i in range(201):
        a = i / 200 * 2 * PI
        r = 0.95 + 1.3 * ((1 + math.cos(5 * a)) / 2) ** 2.2
        (s.lineTo if i else s.moveTo)(r * math.cos(a + PI / 2), r * math.sin(a + PI / 2))
    hole(s, 0.45)
    return grp(5.48, DY, DZ, ext(s, 0.24, "blue", 0, 0, 0, 0.05), ring(0.75, 0.44, 0.42, "brass", -0.02, 0, 0))


part("9:39", "Estrela de fricção", "RS", _estrela)


def _mola_clique_manivela():
    s = Shape().moveTo(-0.55, -0.3).lineTo(0.55, -0.3).lineTo(0.55, 0.3).lineTo(-0.55, 0.3)
    d_hole(s, 0.44, 0.35)
    return ext(s, 0.04, "steel", 5.72, DY, DZ)


part("9:47", "Mola do clique da manivela", "RS", _mola_clique_manivela)


def _manivela():
    H = MANIVELA_MEIA
    k = H / 2.3
    g = grp(5.92, DY, DZ)
    # contorno sem cruzamentos: cubo redondo (r 0,78) unido ao braco que afina ate as pontas (r 0,42)
    def top(x):
        ax = abs(x)
        bar = 0.62 if ax <= 0.5 else 0.62 - 0.20 * (ax - 0.5) / (H - 0.5)
        hub = math.sqrt(max(0.0, 0.78 ** 2 - x * x))
        return max(bar, hub)
    xs = [-H + 2 * H * i / 160 for i in range(161)]
    s = Shape()
    s.absarc(-H, 0, 0.42, PI / 2, PI * 1.5, False)
    for x in xs[1:-1]:
        s.lineTo(x, -top(x))
    s.absarc(H, 0, 0.42, -PI / 2, PI / 2, False)
    for x in reversed(xs[1:-1]):
        s.lineTo(x, top(x))
    hp = Shape()
    hp.pts = [(-0.36, -0.45), (-0.36, 0.45), (0.36, 0.45), (0.36, -0.45)]
    s.holes.append(hp)
    for sg in (-1, 1):
        for d, r in ((0.95, 0.22), (1.45, 0.17), (1.85, 0.12)):
            hole(s, r, sg * (0.95 + (d - 0.95) * k + (k - 1) * 0.4), 0)
    g.add(ext(s, 0.3, "blue", 0, 0, 0, 0.05))
    for sz in (-1, 1):
        kn = lath([[0, 0], [0.3, 0], [0.55, 0.25], [0.78, 0.8], [0.82, 1.5], [0.72, 2.2], [0.45, 2.6], [0, 2.7]], "black", 1, 0.18, 0, sz * H, 40)
        kn.scl = Vector((1, 1, 0.6))
        g.add(kn, cyl(0.12, 0.12, "chrome", 2.9, 0, sz * H, 16))
    g.rot.x = -0.25
    return g


part("9:51", "Manivela com duas manoplas", "RS", _manivela)
part("9:53", "Arruela da porca", "RS", lambda: ring(0.62, 0.44, 0.04, "steel", 6.12, DY, DZ))


def _porca():
    s = hexs(0.62)
    hole(s, 0.43)
    return ext(s, 0.4, "brass", 6.35, DY, DZ, 0.02)


part("9:59", "Porca sextavada", "RS", _porca)
part("10:08", "Parafuso trava da porca", "RS", lambda: round_head(6.12, DY - 0.24, DZ - 0.94, 1, 0.1))


def _capa():
    g = grp(6.15, DY, DZ)
    f, c, r, d = 0.402, 0.8, 0.35, 1.2
    s = Shape().absarc(0, 0, c, PI / 2 - f, -(PI / 2 - f), True)
    s.lineTo(-d + r * math.cos(-(PI / 2 - f)), r * math.sin(-(PI / 2 - f)))
    s.absarc(-d, 0, r, -(PI / 2 - f), PI / 2 - f, True)
    hole(s, 0.1, -d, 0)
    g.add(ext(s, 0.18, "blackGloss", 0.55, 0, 0, 0.04))
    g.add(ring(0.8, 0.66, 0.46, "blackGloss", 0.23, 0, 0), ring(0.24, 0.1, 0.42, "blackGloss", 0.23, 0, d))
    g.add(mk(disc_uv_geo(0.56, 48, 1), "med", 0.687, 0, 0), ring(0.62, 0.56, 0.04, "gold", 0.67, 0, 0))
    g.rot.x = -0.25
    return g


part("10:14", "Capa decorativa da porca", "RS", _capa)
part("10:19", "Parafuso da capa", "RS", lambda: round_head(6.73, DY + 0.297, DZ + 1.163, 1, 0.15, True))
part("10:31", "Calço preto do botão de tensão", "RS", lambda: cyl(0.5, 0.05, "black", 4.92, 0, 0, 32))
part("10:34", "Calço branco de teflon", "RS", lambda: cyl(0.5, 0.04, "white", 4.97, 0, 0, 32))
part("10:40", "Botão de tensão do carretel", "RS", lambda: grp(5.0, 0, 0, knurl(0.7, 0.5, "chrome"), cyl(0.6, 0.06, "chrome", 0.26, 0, 0, 40)))


# ------------------------------------------------------------------ montagem dos objetos do Blender
COLL = {}


def coll(name):
    if name not in COLL:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
        COLL[name] = c
    return COLL[name]


def make_object(name, node, group, tempo=""):
    pivot_mm = CONV @ node.pos
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    slots = []
    for geo, mat, m in node.flat():
        if mat not in slots:
            slots.append(mat)
        n0v, n0f = len(bm.verts), len(bm.faces)
        bm.from_mesh(geo)
        bm.verts.ensure_lookup_table()
        bm.faces.ensure_lookup_table()
        full = Matrix.Translation(-pivot_mm) @ CONV @ m
        bmesh.ops.transform(bm, matrix=full, verts=bm.verts[n0v:])
        if full.determinant() < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces[n0f:])
        for f in bm.faces[n0f:]:
            f.material_index = slots.index(mat)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.002)     # solda tampas e laterais das extrusoes
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for s in slots:
        me.materials.append(material(s))
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(38))
    ob = bpy.data.objects.new(name, me)
    ob.location = pivot_mm
    coll(group).objects.link(ob)
    ob["conjunto"] = group
    if tempo:
        ob["tempo_video"] = tempo
    return ob


def build():
    make_object("Armação base", frame(), "Base")
    for t, n, g, fn in PARTS:
        make_object(n, fn(), GROUPS[g], t)
    for me in list(bpy.data.meshes):
        if me.users == 0:
            bpy.data.meshes.remove(me)


def finalize():
    root = bpy.data.objects.new("Carretilha_Caster400", None)
    bpy.context.scene.collection.objects.link(root)
    for ob in bpy.data.objects:
        if ob is not root and ob.parent is None:
            ob.parent = root
    root.scale = (0.001, 0.001, 0.001)            # mm -> m
    sc = bpy.context.scene
    sc.unit_settings.system = "METRIC"
    sc.unit_settings.length_unit = "MILLIMETERS"


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = argv[argv.index("--out") + 1] if "--out" in argv else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    finalize()
    print("PECAS", len(PARTS), "OBJETOS", len([o for o in bpy.data.objects if o.type == "MESH"]))
    if out:
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))
        print("SALVO", out)


if __name__ == "__main__":
    main()
