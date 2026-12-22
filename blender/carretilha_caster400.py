"""Carretilha Marine Sports Caster 400 (CA400), peca por peca, no Blender (5.2+).

    python3 blender/texturas.py
    blender -b --factory-startup -P blender/carretilha_caster400.py -- --out blender/carretilha_caster400.blend

De onde vem cada medida (ver MEDIDAS.md):
  FOTO   foto de produto da CA400 na capa do video youtu.be/vEg7QTxI6fk. A camera foi calculada pelos
         circulos das tampas (erro medio de 1 pixel) e as posicoes sairam dela.
  QUADRO quadros reais dos dois videos (estrela, tampas por dentro, garfo, pinhao).
  VIDEO  o que o Gemini descreveu do video, quando a peca nao aparece nas imagens.
Escala: tampas de 62 mm de diametro (faixa do video: 60 a 65 mm). Milimetros; a raiz tem escala 0,001.

Eixos: X = eixo do carretel (+X = manivela), Y = frente (guia de linha), Z = cima.
"""
import bpy
import bmesh
import math
import os
import sys
from mathutils import Vector, Matrix

# ---------------------------------------------------------------- medidas (mm)
R = 31.0            # raio das tampas
HALF = 21.4         # meio vao entre os aros (FOTO: vao de 43 mm)
RING = 24.8         # face de fora dos aros, onde a tampa encosta (FOTO)
FACE_R = 35.3       # face plana da tampa direita (FOTO: lateral de 10,5 mm)
FACE_L = -37.3      # face da tampa esquerda (FOTO: 12,5 mm)
CY, CZ = 16.2, -1.0 # eixo da manivela, a frente do carretel (FOTO e QUADRO: 0,53 do raio da tampa)
BULGE = 39.3        # topo do ressalto em ovo da tampa direita
ST0, ST1 = 51.2, 54.0     # estrela (FOTO: plano em 52,6)
ARM0, ARM1 = 55.4, 58.0   # braco da manivela (FOTO)
CAP1 = 64.6         # topo da capa da porca (FOTO)
KNOB1 = 90.6        # ponta das manoplas (FOTO)
ARM_HALF = 38.0     # do eixo ao centro de cada manopla (FOTO)
ARM_ANG = -23.0     # angulo do braco na foto
PIL = [(27.0, 54), (26.5, 181), (26.5, 238), (26.5, 316)]   # colunas: raio, angulo (FOTO + VIDEO)
TY, TZ = 26.2, 3.7  # tubo do guia de linha (FOTO)
GM, G_T, P_T = 0.426, 64, 12      # coroa 64 x pinhao 12 = 5,3:1, na distancia medida entre os eixos

# ---------------------------------------------------------------- utilidades
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


COLL = {}


def coll(name):
    if name not in COLL:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
        COLL[name] = c
    return COLL[name]


MATS = {}


def mat(name, color, metal=0.0, rough=0.5, transm=0.0, coat=0.0, alpha=1.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*color, 1.0)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if transm:
        b.inputs["Transmission Weight"].default_value = transm
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.08
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
    m.diffuse_color = (*color, alpha)
    MATS[name] = m
    return m


TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), "texturas")


def mat_img(name, image, metal=0.0, rough=0.4):
    """Material com a inscricao (PNG com fundo transparente) por cima da peca."""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tn = nt.nodes.new("ShaderNodeTexImage")
    tn.image = bpy.data.images.load(os.path.join(TEX, image))
    nt.links.new(tn.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(tn.outputs["Alpha"], b.inputs["Alpha"])
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    MATS[name] = m
    return m


def join_into(target, *others):
    bpy.ops.object.select_all(action="DESELECT")
    for o in others:
        o.select_set(True)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.join()
    uvs = target.data.uv_layers
    if len(uvs):
        uvs.active_index = 0
        uvs[0].active_render = True
    return target


def finish(obj, group, material, smooth_angle=35, bevel=0.0, desc=""):
    for c in obj.users_collection:
        c.objects.unlink(obj)
    coll(group).objects.link(obj)
    if obj.type == "MESH":
        me = obj.data
        if not me.materials:
            me.materials.append(material)
        else:
            me.materials[0] = material
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(smooth_angle))
        if bevel > 0:
            md = obj.modifiers.new("Bevel", "BEVEL")
            md.width = bevel
            md.segments = 2
            md.limit_method = "ANGLE"
            md.angle_limit = math.radians(40)
            md.harden_normals = True
    obj["conjunto"] = group
    if desc:
        obj["descricao"] = desc
    return obj


def mesh_obj(name, bm):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def recalc(bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])


def lathe(name, profile, seg=96):
    """Gira um perfil fechado [(x, r), ...] em volta do eixo X."""
    bm = bmesh.new()
    verts = [bm.verts.new((x, 0.0, r)) for x, r in profile]
    edges = [bm.edges.new((verts[i], verts[(i + 1) % len(verts)])) for i in range(len(verts))]
    bmesh.ops.spin(bm, geom=verts + edges, cent=(0, 0, 0), axis=(1, 0, 0),
                   angle=math.tau, steps=seg, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=1e-5)
    loose = [e for e in bm.edges if not e.link_faces]
    bmesh.ops.delete(bm, geom=loose, context="EDGES")
    recalc(bm)
    return mesh_obj(name, bm)


def prism(name, outline, x0, x1, holes=()):
    """Extruda um contorno 2D [(y, z), ...] no plano YZ entre x0 e x1."""
    bm = bmesh.new()
    vs = [bm.verts.new((x0, y, z)) for y, z in outline]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    moved = [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=moved, vec=(x1 - x0, 0, 0))
    recalc(bm)
    ob = mesh_obj(name, bm)
    return ob


def cyl(name, r, x0, x1, y=0.0, z=0.0, seg=48):
    return lathe_at(name, [(x0, 0), (x0, r), (x1, r), (x1, 0)], y, z, seg)


def tube(name, ro, ri, x0, x1, y=0.0, z=0.0, seg=48):
    return lathe_at(name, [(x0, ri), (x0, ro), (x1, ro), (x1, ri)], y, z, seg)


def lathe_at(name, profile, y=0.0, z=0.0, seg=64):
    ob = lathe(name, profile, seg)
    ob.location = (0, y, z)
    return ob


def bool_cut(target, cutter, solver="EXACT"):
    md = target.modifiers.new("Corte", "BOOLEAN")
    md.operation = "DIFFERENCE"
    md.object = cutter
    md.solver = solver
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.select_all(action="DESELECT")
    target.select_set(True)
    bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def box(name, sx, sy, sz, loc):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    ob = mesh_obj(name, bm)
    ob.location = loc
    return ob


def gear_outline(teeth, module, cy=0.0, cz=0.0, phase=0.0):
    rp = module * teeth / 2
    ra, rf = rp + module, rp - 1.25 * module
    pts = []
    for i in range(teeth):
        a = phase + i * math.tau / teeth
        w = math.tau / teeth
        for frac, r in ((0.0, rf), (0.18, rf), (0.32, ra), (0.50, ra), (0.64, rf)):
            t = a + frac * w
            pts.append((cy + r * math.cos(t), cz + r * math.sin(t)))
    return pts


def gear(name, teeth, module, x0, x1, bore, cy=0.0, cz=0.0, spokes=0):
    ob = prism(name, gear_outline(teeth, module, cy, cz), x0, x1)
    bool_cut(ob, cyl(name + "_furo", bore, x0 - 1, x1 + 1, cy, cz, 32))
    if spokes:
        rp = module * teeth / 2
        for i in range(spokes):
            a = i * math.tau / spokes + math.pi / spokes
            rr = (rp * 0.62 + bore * 1.8) / 2
            hole = cyl(name + "_janela", rp * 0.2, x0 - 1, x1 + 1,
                       cy + rr * math.cos(a), cz + rr * math.sin(a), 32)
            bool_cut(ob, hole)
    return ob


def circle_pts(r, cy=0.0, cz=0.0, n=48, a0=0.0):
    return [(cy + r * math.cos(a0 + i * math.tau / n), cz + r * math.sin(a0 + i * math.tau / n)) for i in range(n)]


def screw(name, head_r, head_h, shank_r, length, x_face, y, z, direction=1, kind="fenda"):
    """Parafuso com cabeca abaulada; direction=+1 cabeca para +X."""
    d = direction
    prof = [(x_face - d * length, 0), (x_face - d * length, shank_r), (x_face, shank_r),
            (x_face, head_r), (x_face + d * head_h * 0.45, head_r * 0.96),
            (x_face + d * head_h * 0.8, head_r * 0.75), (x_face + d * head_h, head_r * 0.3),
            (x_face + d * head_h, 0)]
    if d < 0:
        prof = list(reversed(prof))
    ob = lathe_at(name, prof, y, z, 32)
    top = x_face + d * head_h
    w = head_r * 0.28
    cutters = [box(name + "_f1", head_h * 1.4, head_r * 2.4, w, (top, y, z))]
    if kind == "phillips":
        cutters.append(box(name + "_f2", head_h * 1.4, w, head_r * 2.4, (top, y, z)))
    for c in cutters:
        bool_cut(ob, c)
    return ob


def polar(r, ang_deg):
    a = math.radians(ang_deg)
    return r * math.cos(a), r * math.sin(a)


# ---------------------------------------------------------------- formas novas
def orient(ob, y, z, ang=0.0, x=0.0):
    ob.location = (x, y, z)
    ob.rotation_euler = (math.radians(ang), 0, 0)
    return ob


def bake(ob):
    """Aplica posicao, giro e escala na malha."""
    ob.data.transform(ob.matrix_basis)
    if ob.matrix_basis.determinant() < 0:
        ob.data.flip_normals()
    ob.matrix_basis = Matrix()
    return ob


def loft(name, rings, close=True):
    """Liga secoes (listas de pontos 3D com o mesmo numero de vertices)."""
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in r] for r in rings]
    n = len(vs[0])
    for a, b in zip(vs, vs[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if close:
        bm.faces.new(vs[0])
        bm.faces.new(vs[-1])
    recalc(bm)
    return mesh_obj(name, bm)


def hull(circles, n=96):
    """Contorno convexo que envolve varios circulos (y, z, r)."""
    out = []
    for i in range(n):
        a = math.tau * i / n
        d = (math.cos(a), math.sin(a))
        c = max(circles, key=lambda c: c[0] * d[0] + c[1] * d[1] + c[2])
        out.append((c[0] + c[2] * d[0], c[1] + c[2] * d[1]))
    clean = [out[0]]
    for q in out[1:]:
        if math.dist(q, clean[-1]) > 1e-3:
            clean.append(q)
    return clean


def wire(name, pts, r, seg=8, closed=False):
    """Arame redondo ao longo de pontos 3D."""
    pts = [Vector(q) for q in pts]
    n = len(pts)
    rings = []
    up = Vector((0.13, 0.97, 0.21))
    for i, q in enumerate(pts):
        t = (pts[(i + 1) % n] - pts[i - 1]) if closed else (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)])
        t.normalize()
        u = (up - t * up.dot(t))
        if u.length < 1e-3:
            u = t.orthogonal()
        u.normalize()
        up = u
        v = t.cross(u)
        rings.append([q + r * (math.cos(math.tau * k / seg) * u + math.sin(math.tau * k / seg) * v) for k in range(seg)])
    if closed:
        rings.append(rings[0])
    ob = loft(name, rings, close=not closed)
    return ob


def helix(name, r, x0, x1, turns, wr, y=0.0, z=0.0, sign=1, step=18):
    n = int(turns * step)
    return wire(name, [(x0 + (x1 - x0) * i / n, y + r * math.cos(sign * math.tau * turns * i / n),
                        z + r * math.sin(sign * math.tau * turns * i / n)) for i in range(n + 1)], wr, 6)


def d_outline(r, flat, cy, cz, ang=0.0, n=48):
    """Contorno redondo com duas faces planas (furo em D duplo)."""
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    pts = []
    for i in range(n):
        a = math.tau * i / n
        u, v = max(-flat, min(flat, r * math.cos(a))), r * math.sin(a)
        pts.append((cy + u * ca - v * sa, cz + u * sa + v * ca))
    return pts


def saw(teeth, ro, ri, cy, cz):
    pts = []
    for i in range(teeth):
        a0 = math.tau * i / teeth
        w = math.tau / teeth
        for f, r in ((0, ri), (0.25, ri + 0.25 * (ro - ri)), (0.55, ri + 0.75 * (ro - ri)), (0.8, ro), (0.86, ri + 0.4 * (ro - ri))):
            pts.append((cy + r * math.cos(a0 + f * w), cz + r * math.sin(a0 + f * w)))
    return pts


def paint(ob, m):
    ob.data.materials.clear()
    ob.data.materials.append(m)
    return ob


def decal(name, x, y, z, w, h, side, m, ang=0.0):
    """Etiqueta plana de w x h mm numa face perpendicular a X, legivel por fora; ang gira a leitura."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    q = []
    for u, v in ((0, 0), (1, 0), (1, 1), (0, 1)):
        a, b = (u - 0.5) * w, (v - 0.5) * h
        a, b = a * ca - b * sa, a * sa + b * ca
        q.append((bm.verts.new((x, y + side * a, z + b)), (u, v)))
    f = bm.faces.new([k[0] for k in (q if side > 0 else q[::-1])])
    for l, k in zip(f.loops, q if side > 0 else q[::-1]):
        l[uv].uv = k[1]
    ob = mesh_obj(name, bm)
    ob.data.materials.append(m)
    return ob


def knurled(name, r, x0, x1, y, z, teeth, depth, bevel=0.5):
    """Cilindro recartilhado com bordas chanfradas."""
    def ring_(x, k):
        out = []
        for i in range(teeth * 4):
            a = math.tau * i / (teeth * 4)
            rr = (r - (depth if i % 4 in (0, 3) else 0)) * k
            out.append((x, y + rr * math.cos(a), z + rr * math.sin(a)))
        return out
    k = 1 - bevel / r
    return loft(name, [ring_(x0, k), ring_(x0 + bevel, 1), ring_(x1 - bevel, 1), ring_(x1, k)])


# ---------------------------------------------------------------- materiais
def materials():
    return dict(
        azul=mat("Alumínio anodizado azul", (0.012, 0.085, 0.46), 0.92, 0.26, coat=0.35),
        cromo=mat("Cromado", (0.84, 0.85, 0.87), 1.0, 0.10),
        prata=mat("Aro prateado acetinado", (0.78, 0.78, 0.77), 1.0, 0.30),
        acetinado=mat("Cromo acetinado", (0.80, 0.80, 0.81), 1.0, 0.24),
        inox=mat("Aço inox", (0.62, 0.62, 0.63), 1.0, 0.33),
        aco=mat("Aço escuro", (0.33, 0.34, 0.36), 1.0, 0.38),
        latao=mat("Latão", (0.72, 0.50, 0.20), 1.0, 0.30),
        arame=mat("Arame dourado", (0.86, 0.60, 0.22), 1.0, 0.18),
        preto=mat("Plástico preto fosco", (0.017, 0.019, 0.021), 0.0, 0.5),
        borracha=mat("Manopla preta emborrachada", (0.016, 0.017, 0.019), 0.0, 0.62),
        brilho=mat("Plástico preto brilhante", (0.010, 0.010, 0.012), 0.0, 0.22, coat=0.5),
        branco=mat("Nylon branco", (0.80, 0.82, 0.76), 0.0, 0.42),
        teflon=mat("Teflon", (0.92, 0.92, 0.90), 0.0, 0.5),
        carbono=mat("Fibra de carbono", (0.045, 0.047, 0.05), 0.25, 0.45),
        cobre=mat("Cobre", (0.72, 0.33, 0.18), 1.0, 0.3),
        linha=mat("Linha verde", (0.075, 0.15, 0.03), 0.0, 0.55),
        ouro=mat("Alumínio dourado do carretel", (0.86, 0.50, 0.08), 1.0, 0.20, coat=0.3),
        creme=mat("Medalhão dourado claro", (0.80, 0.62, 0.38), 0.75, 0.35),
        furo=mat("Fundo escuro", (0.01, 0.01, 0.012), 0.0, 0.8),
    )


G_ARM, G_SP, G_R, G_L = "Armação", "Carretel", "Lado direito (manivela)", "Ponte esquerda"


# ---------------------------------------------------------------- pecas
def build():
    M = materials()
    done = {}

    def put(ob, group, m, ex=(0, 0, 0), bevel=0.0, desc="", angle=35):
        """Aplica posicao, material e grava para onde a peca vai na vista explodida (mm, eixos do Blender)."""
        bake(ob)
        finish(ob, group, m, smooth_angle=angle, bevel=bevel, desc=desc)
        ob["explodir"] = [float(v) for v in ex]
        # origem no centro da peca
        bb = [Vector(c) for c in ob.bound_box]
        c = sum(bb, Vector()) / 8
        ob.data.transform(Matrix.Translation(-c))
        ob.location = c
        done[ob.name] = ob
        return ob

    def multi(ob, *others):
        for o in others:
            bake(o)
        bake(ob)
        return join_into(ob, *others)

    def smooth(ob, ang=35):
        ob.data.shade_smooth()
        ob.data.set_sharp_from_angle(angle=math.radians(ang))
        return ob

    # ===== Armacao cromada: dois aros vazados, quatro colunas e o pe (FOTO; VIDEO 6:14) =====
    parts = []
    for s in (-1, 1):
        ringp = lathe("aro", [(s * x, r) for x, r in
                              [(HALF, 22.6), (HALF, R - 0.6), (HALF + 0.5, R + 0.2), (RING - 0.3, R + 0.2), (RING, R - 0.1),
                               (RING, R - 1.3), (HALF + 1.5, R - 1.3), (HALF + 1.5, 22.6)]], 128)
        parts.append(paint(ringp, M["prata"]))
    for r, a in PIL:
        y, z = polar(r, a)
        parts.append(paint(cyl("coluna", 1.9, -HALF, HALF, y, z, 28), M["acetinado"]))
        parts.append(paint(cyl("espiga e", 1.15, -RING - 6.5, -HALF, y, z, 16), M["inox"]))
        parts.append(paint(cyl("espiga d", 1.15, HALF, RING + 5.0, y, z, 16), M["inox"]))
    frame = multi(parts[0], *parts[1:])
    frame.name = "Armação cromada"
    put(frame, G_ARM, M["prata"], desc="Dois aros vazados ligados por quatro colunas")

    # pe curvo preso as duas colunas de baixo
    fl, zb = 33.0, -27.6
    rings = []
    for i in range(41):
        t = -1 + 2 * i / 40
        y = t * fl
        w = 7.0 * (1 - 0.18 * abs(t) ** 3) * (1 if abs(t) < 0.93 else math.sqrt(max(0.05, 1 - ((abs(t) - 0.93) / 0.07) ** 2 * 0.75)))
        th = 1.5
        zc = zb + 2.6 * abs(t) ** 2.2
        rings.append([(-w, y, zc), (-w + 0.8, y, zc - 0.7 + 0.35), (w - 0.8, y, zc - 0.35), (w, y, zc),
                      (w, y, zc + th), (w * 0.4, y, zc + th + 0.15), (-w * 0.4, y, zc + th + 0.15), (-w, y, zc + th)])
    foot = paint(loft("Pé de fixação na vara", rings), M["prata"])
    saddles = []
    for a in (238, 316):
        y, z = polar(26.5, a)
        saddles.append(paint(tube("abraçadeira", 2.8, 1.9, -7.0, 7.0, y, z, 28), M["prata"]))
        saddles.append(paint(box("apoio", 14.0, 4.6, max(1.0, z - 1.8 - (zb + 1.4)), (0, y * 0.98, (z - 1.8 + zb + 1.4) / 2)), M["prata"]))
        for x in (-4.0, 4.0):
            saddles.append(paint(cyl("rebite", 1.0, -0.4, 0.4, 0, 0, 16), M["inox"]))
            saddles[-1].rotation_euler = (0, math.radians(90), 0)
            saddles[-1].location = (x, y * 0.98, zb + 0.15)
    foot = multi(foot, *saddles)
    put(foot, G_ARM, M["prata"], ex=(0, 0, -16), bevel=0.2, desc="Pé curvo que prende no porta-carretilha da vara")

    # ===== Apoio de polegar: capa preta larga e cavada, com emblema oval CA400 (FOTO) =====
    def cover_ring(x):
        t = x / HALF
        out_, in_ = [], []
        n = 30
        for i in range(n + 1):
            f = i / n
            # borda de tras em diagonal (95 graus do lado do alarme, 84 do lado da manivela); pontas abracam a coluna
            end = 95 - 8 * min(1.0, (x + HALF) / HALF) ** 1.0 - (3.0 * x / HALF if x > 0 else 0)
            start = 57.5 - 9.5 * max(0.0, min(1.0, (abs(x) - 17.6) / 0.6))
            a = start + (end - start) * f
            dip = 2.2 * (1 - abs(t) ** 2.0) * min(1.0, max(0.0, (a - 58) / 26)) ** 1.2
            r = 31.0 - 0.8 * (1 - min(1.0, f / 0.08)) - dip - 0.9 * max(0.0, (f - 0.92) / 0.08) ** 2
            a2 = a
            y, z = polar(r, a2)
            out_.append((x, y, z))
            # por dentro a capa engrossa na frente e abraca a coluna
            y, z = polar(r - 1.9 - (3.2 * max(0.0, 1 - f / 0.22) if abs(x) < 17.6 else 0), a2)
            in_.append((x, y, z))
        return out_ + in_[::-1]
    xs = [-HALF + 0.15 + (2 * HALF - 0.3) * i / 60 for i in range(61)]
    pad = paint(loft("Apoio de polegar", [cover_ring(x) for x in xs]), M["preto"])
    bake(pad)
    # emblema oval, legivel de frente (o lado do guia de linha)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    ex0, ea, ew, eh = 8.6, 68.5, 8.4, 2.9
    def on_pad(x, a, lift):
        ring_ = cover_ring(x)[:31]
        ang = [math.degrees(math.atan2(q[2], q[1])) for q in ring_]
        for q0, q1, a0, a1 in zip(ring_, ring_[1:], ang, ang[1:]):
            if a0 <= a <= a1:
                t = (a - a0) / (a1 - a0)
                y, z = q0[1] + (q1[1] - q0[1]) * t, q0[2] + (q1[2] - q0[2]) * t
                r = math.hypot(y, z) + lift
                return (x, r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
        raise ValueError(a)
    grid = []
    for i in range(8):
        k = i / 7
        grid.append([])
        for j in range(48 if i else 1):
            t = math.tau * j / 48
            dx, dv = k * ew * math.cos(t), k * eh * math.sin(t)
            grid[-1].append((bm.verts.new(on_pad(ex0 - dx, ea + math.degrees(dv / 30.0), 0.12)), (0.5 + 0.5 * k * math.cos(t), 0.5 + 0.5 * k * math.sin(t))))
    for i in range(1, 8):
        for j in range(48):
            jj = (j + 1) % 48
            q = [grid[i][j], grid[i][jj]] + ([grid[0][0]] if i == 1 else [grid[i - 1][jj], grid[i - 1][j]])
            f = bm.faces.new([k_[0] for k_ in q])
            for l, k_ in zip(f.loops, q):
                l[uvl].uv = k_[1]
    emb = mesh_obj("emblema", bm)
    emb.data.materials.append(mat_img("Emblema CA400", "emblema_ca400.png", 0.0, 0.6))
    pad = multi(pad, emb)
    put(pad, G_ARM, M["preto"], ex=(0, 6, 26), angle=50, desc="Capa preta larga e cavada para o polegar, com o emblema oval CA400")

    # ===== Guia de linha (FOTO; VIDEO 7:05 a 7:58) =====
    TR = 3.1
    tg = tube("Tubo-guia ranhurado", TR, TR - 0.55, -RING + 0.6, 23.0, TY, TZ, 40)
    bake(tg)
    bool_cut(tg, box("rasgo", 2 * HALF - 5, 2.4, 4.0, (0, TY, TZ - TR)))
    put(tg, G_ARM, M["acetinado"], ex=(0, 26, -4), desc="Tubo cromado com rasgo no comprimento, por onde a unha alcança o sem-fim")
    worm = [paint(cyl("Eixo sem-fim", 2.15, -RING + 1.0, 21.4, TY, TZ, 32), M["inox"]),
            paint(cyl("ponta", 1.3, -RING - 1.9, -RING + 1.0, TY, TZ, 20), M["inox"]), paint(cyl("ponta d", 1.3, 21.4, 25.3, TY, TZ, 20), M["inox"])]
    for sg in (1, -1):
        worm.append(paint(helix("sulco", 2.05, -HALF + 3, HALF - 3, 5.0, 0.42, TY, TZ, sg, 22), M["furo"]))
    wg = paint(gear("engrenagem do sem-fim", 10, 0.6, -RING - 1.8, -RING - 0.1, 1.3, TY, TZ), M["latao"])
    put(multi(worm[0], *worm[1:], wg), G_ARM, M["inox"], ex=(-4, 44, -6), desc="Sem-fim de sulco duplo cruzado, com engrenagem de latão na ponta esquerda")
    put(multi(paint(tube("Bucha plástica do sem-fim", 2.4, 1.35, 21.6, 23.1, TY, TZ, 28), M["branco"]),
              paint(tube("aba", 3.3, 1.35, 23.05, 23.55, TY, TZ, 28), M["branco"])), G_ARM, M["branco"], ex=(9, 44, -6), desc="Bucha branca com aba")
    put(tube("Calço de aço", 2.3, 1.35, 23.7, 24.0, TY, TZ, 28), G_ARM, M["inox"], ex=(13, 44, -6))
    put(tube("Calço de latão", 2.3, 1.35, 24.1, 24.4, TY, TZ, 28), G_ARM, M["latao"], ex=(17, 44, -6))
    ec = [(24.85, TY + 1.75 * math.cos(t), TZ + 1.75 * math.sin(t)) for t in [math.radians(-60 + 300 * i / 30) for i in range(31)]]
    put(wire("Presilha E", ec, 0.42, 6), G_ARM, M["aco"], ex=(21, 44, -6), desc="Presilha de aço em E que trava o sem-fim")

    # carro: esfera com bracos, inclinado para o arame passar pela coluna da frente
    by, bz = polar(27.0, 54)
    tilt = math.degrees(math.atan2(bz - TZ, by - TY)) - 98        # 0 = em pe
    def up_part(prof, seg=40):       # torneado em volta do eixo do carro
        ob = lathe("t", prof, seg)
        ob.data.transform(Matrix.Rotation(math.radians(-90), 4, "Y"))     # X -> Z
        return ob
    sph = up_part([(5.3 * math.cos(math.radians(180 - 180 * i / 24)), 5.3 * math.sin(math.radians(180 - 180 * i / 24))) for i in range(25)])
    neck = up_part([(2.5, 0), (2.5, 3.2), (8.6, 3.2), (9.0, 2.8), (9.0, 0)])
    collar = up_part([(-7.0, 0), (-7.0, 3.0), (-2.5, 3.0), (-2.5, 0)])
    axh = tube("luva", TR + 1.25, TR + 0.1, -4.6, 4.6, 0, 0, 36)
    car = [paint(o, M["acetinado"]) for o in (sph, neck, collar, axh)]
    bake(car[0])
    bool_cut(car[0], cyl("furo", TR + 0.1, -8, 8, 0, 0, 36))
    for o in car[1:3]:
        bake(o)
        bool_cut(o, cyl("furo", TR + 0.1, -8, 8, 0, 0, 36))
    car = multi(car[0], *car[1:])
    car.name = "Carro do guia de linha"
    orient(car, TY, TZ, tilt)
    put(car, G_ARM, M["acetinado"], ex=(0, 40, 2), desc="Carro cromado do guia: corpo redondo que corre no tubo")
    # arame: grampo em U invertido que abraca a coluna da frente
    top, gap = 19.4, 1.5
    pts = [(-gap, 0, 6.5 + (top - 6.5) * i / 12) for i in range(13)]
    pts += [(-gap * math.cos(t), 0, top + gap * math.sin(t)) for t in [math.pi * i / 12 for i in range(1, 12)]]
    pts += [(gap, 0, top - (top - 6.5) * i / 12) for i in range(13)]
    pts = [(x, 1.2 * math.sin(math.pi * min(1.0, max(0.0, (z - 7.0) / 14.0))), z) for x, y, z in pts]
    wr = wire("Arame dourado do guia", pts, 0.52, 10)
    orient(wr, TY, TZ, tilt)
    put(wr, G_ARM, M["arame"], ex=(0, 40, 14), desc="Arame dourado dobrado em U, por onde a linha passa")
    capn = knurled("Tampa do pino-guia", 3.6, -13.2, -5.8, 0, 0, 40, 0.05, 0.5)
    capn.data.transform(Matrix.Rotation(math.radians(-90), 4, "Y"))
    slot_ = paint(box("fenda", 4.6, 0.7, 0.5, (0, 0, -13.1)), M["furo"])
    paint(capn, M["acetinado"])
    capn = multi(capn, slot_)
    orient(capn, TY, TZ, tilt)
    put(capn, G_ARM, M["acetinado"], ex=(0, 46, -14), desc="Tampa serrilhada que prende a unha do guia")

    # ===== Carretel dourado (FOTO; VIDEO 5:24) =====
    W = HALF - 1.0
    prof = [(-W, 2.0), (-W, 6.0), (-W + 0.7, 17.5), (-W, 20.0), (-W, 21.2), (-W + 0.5, 21.6), (-W + 1.5, 21.6), (-W + 1.9, 21.0),
            (-W + 9.5, 10.4), (-W + 11.0, 9.6)]
    prof += [(-x, r) for x, r in prof[::-1]]
    put(lathe("Carretel com linha", prof, 128), G_SP, M["ouro"], ex=(0, -70, 0), desc="Carretel de alumínio dourado com abas em cone")
    lp = []
    for i in range(25):
        x = -(W - 7.0) + 2 * (W - 7.0) * i / 24
        lp.append((x, 13.4 + 0.18 * (i % 2) - 0.25 * abs(i - 12) / 12))
    put(lathe("Linha enrolada", [(-(W - 9.6), 9.7)] + lp + [((W - 9.6), 9.7)], 96), G_SP, M["linha"], ex=(0, -70, 0), angle=60, desc="Linha multifilamento verde")
    put(multi(paint(cyl("Eixo do carretel", 1.6, -33.8, 38.5, 0, 0, 28), M["inox"]),
              paint(gear("engrenagem do carretel", 12, 0.76, -29.2, -W - 0.6, 1.6), M["branco"]),
              paint(tube("colar", 2.6, 1.6, 21.3, 22.9, 0, 0, 24), M["preto"])), G_SP, M["inox"], ex=(0, -70, 0),
        desc="Eixo de aço com a engrenagem branca de 12 dentes do guia de linha")
    pin = cyl("Pino das sapatas", 0.45, -6.6, 6.6, 0, 0, 14)
    pin.rotation_euler = (0, 0, math.radians(90))
    pin.location = (22.1, 0, 0)
    put(pin, G_SP, M["inox"], ex=(0, -70, 0), desc="Haste com dois pinos opostos do freio centrífugo")
    for i, s in enumerate((1, -1)):
        sh = tube(f"Sapata de freio {i+1}", 0.9, 0.5, -1.2, 1.2, 0, 0, 24)
        sh.rotation_euler = (0, 0, math.radians(90))
        sh.location = (22.1, s * 5.3, 0)
        put(sh, G_SP, M["branco"], ex=(0, -70 + s * 7, 0), desc="Sapata branca do freio centrífugo")

    # ===== Lado direito: placa e mecanismo (QUADROS do garfo e do pinhao; VIDEO 9:01 a 12:24) =====
    x = RING
    disc = tube("Placa de suporte direita", 28.8, 4.0, HALF + 1.7, HALF + 2.9, 0, 0, 96)
    bake(disc)
    for r, a in PIL:
        y, z = polar(r, a)
        bool_cut(disc, cyl("f", 1.35, 0, 60, y, z, 16))
    bool_cut(disc, box("janela", 10, 7.0, 5.0, (HALF + 2, *polar(24.5, 215))))
    P1 = HALF + 2.9
    bool_cut(disc, cyl("f", 3.7, 0, 60, TY, TZ, 28))
    dparts = [paint(disc, M["inox"]), paint(tube("tambor do freio", 8.3, 7.0, 21.2, P1 - 1.1, 0, 0, 48), M["latao"]), paint(tube("anel de latão", 6.4, 4.0, P1 - 0.1, P1 + 0.9, 0, 0, 40), M["latao"]),
              paint(cyl("pino da manivela", 2.3, P1 - 0.2, 57.5, CY, CZ, 24), M["aco"])]
    for a in (92, 285):
        y, z = polar(17.3, a)
        dparts.append(paint(tube("coluna da tampa", 2.1, 0.9, P1 - 0.1, FACE_R - 1.1, y, z, 24), M["latao"]))
    for a in (150, 118):
        y, z = polar(21.0, a)
        dparts.append(paint(cyl("pino", 0.9, P1 - 0.1, P1 + 3.0, y, z, 16), M["latao"]))
    put(multi(dparts[0], *dparts[1:]), G_R, M["inox"], ex=(16, 0, 0), desc="Disco de aço com anel de latão, pino da manivela e colunas da tampa")
    for i, s in enumerate((1, -1)):
        put(tube(f"Coluna-guia de latão {i+1}", 1.3, 0.55, P1, P1 + 10.0, 0, s * 11.5, 24), G_R, M["latao"], ex=(24, 0, 0), bevel=0.15, desc="Coluna de latão por onde o garfo do pinhão corre")
        y, z = polar(5.2, 135 + 180 * i)
        put(screw(f"Parafuso da bucha {i+1}", 0.95, 0.6, 0.5, 2.0, P1 + 0.9, y, z, 1, "phillips"), G_R, M["inox"], ex=(24, 0, 0))
    # came com o botao preto de desarme atras do carretel
    A0, A1 = 203, 233
    cam = tube("Came da embreagem e botão do polegar", 9.6, 6.6, P1 + 1.2, P1 + 2.0, 0, 0, 48)
    bake(cam)
    bool_cut(cam, box("abertura", 20, 14, 24, (P1, 10.5, 0)))
    armc = prism("haste", [polar(8.5, 205), polar(8.5, 231), polar(26.5, 222), polar(26.5, 211)], P1 + 1.2, P1 + 2.0)
    def bar_ring(x, k=1.0):
        out = []
        n = 28
        for i in range(n + 1):
            a = A0 + (A1 - A0) * i / n
            rib = 0.42 * (0.5 - 0.5 * math.cos(math.tau * 7 * i / n)) if 1 < i < n - 1 else 0
            out.append((x, *polar(27.0 + 3.4 * k - rib - 0.9 * (abs(2 * i / n - 1) ** 4), a)))
        for i in range(n, -1, -1):
            out.append((x, *polar(26.8, A0 + (A1 - A0) * i / n)))
        return out
    bar = loft("botao", [bar_ring(x_, k_) for x_, k_ in ((-HALF + 1.2, 0.75), (-HALF + 2.2, 1), (HALF - 2.2, 1), (HALF - 1.2, 0.75))])
    ext_ = prism("braço do botão", [polar(27.0, 208), polar(27.0, 224), polar(29.0, 224), polar(29.0, 208)], HALF - 2, P1 + 2.0)
    put(multi(paint(cam, M["inox"]), paint(armc, M["inox"]), paint(bar, M["preto"]), paint(ext_, M["preto"])), G_R, M["inox"], ex=(30, -14, -8),
        desc="Chapa do desarme com a barra preta estriada, atrás do carretel")
    # lingueta, parafuso e arruela da catraca
    ly, lz = CY - 1.5, CZ + 13.2
    ling = prism("Lingueta de retenção", hull([(ly, lz, 1.7), (ly + 4.6, lz - 2.6, 0.7)], 40), P1 + 1.0, P1 + 1.9)
    put(ling, G_R, M["inox"], ex=(34, 0, 6), bevel=0.1, desc="Lingueta que trava a catraca e impede a manivela de voltar")
    put(tube("Arruela de cobre", 1.7, 0.7, P1 + 0.4, P1 + 0.8, ly, lz, 24), G_R, M["cobre"], ex=(29, 0, 6))
    put(screw("Parafuso da lingueta", 1.5, 0.8, 0.6, 2.2, P1 + 2.0, ly, lz, 1, "fenda"), G_R, M["inox"], ex=(40, 0, 6))

    # eixo de latao com dois rebaixos, catraca, coroa e arruelas
    sleeve = [paint(tube("Eixo de latão da manivela", 4.0, 2.4, P1 + 0.4, 62.4, 0, 0, 48), M["latao"])]
    bake(sleeve[0])
    for s in (-1, 1):
        bool_cut(sleeve[0], box("plano", 70, 6, 12, (P1 + 1.6 + 35, s * (3.25 + 3), 0)))
    sleeve.append(paint(tube("flange", 6.2, 2.4, P1 + 0.3, P1 + 1.1, 0, 0, 40), M["latao"]))
    for k in range(9):
        sleeve.append(paint(tube("rosca", 4.05, 3.3, 57.6 + k * 0.52, 57.85 + k * 0.52, 0, 0, 36), M["latao"]))
    sl = multi(sleeve[0], *sleeve[1:])
    orient(sl, CY, CZ, ARM_ANG)
    put(sl, G_R, M["latao"], ex=(46, 0, 0), desc="Luva de latão com dois lados planos e rosca na ponta")

    def d_part(name, outline, x0, x1, m, ex, **k):
        ob = prism(name, outline, x0, x1)
        bool_cut(ob, prism("furo", d_outline(4.05, 3.3, CY, CZ, ARM_ANG), x0 - 1, x1 + 1))
        return put(ob, G_R, m, ex=ex, **k)
    d_part("Catraca anti-reverso", saw(19, 10.4, 8.6, CY, CZ), 25.6, 26.8, M["inox"], (52, 0, 0), desc="Roda dentada de aço com 19 dentes de serra")
    put(tube("Arruela pequena do came", 5.4, 4.1, 26.9, 27.2, CY, CZ, 36), G_R, M["inox"], ex=(57, 0, 0))
    ga = 180 + math.degrees(math.atan2(CZ, CY))
    crown = prism("Engrenagem principal (coroa)", gear_outline(G_T, GM, CY, CZ, 0.0), 27.4, 30.8)
    bool_cut(crown, cyl("furo", 4.3, 20, 40, CY, CZ, 36))
    bool_cut(crown, cyl("rebaixo", 10.9, 28.9, 40, CY, CZ, 64))
    put(crown, G_R, M["latao"], ex=(64, 0, 0), desc=f"Coroa de latão com {G_T} dentes e rebaixo para as arruelas do freio")
    put(tube("Arruela de fricção de carbono", 10.6, 4.4, 28.95, 29.75, CY, CZ, 64), G_R, M["carbono"], ex=(71, 0, 0), desc="Disco de fibra de carbono do freio")
    d_part("Arruela de pressão chaveada", circle_pts(10.6, CY, CZ, 64), 29.8, 30.75, M["inox"], (77, 0, 0), desc="Arruela de aço com furo de dois lados planos")

    # pinhao com canal e garfo branco de duas argolas (QUADRO: garfo e pinhao na mao)
    pn = gear("Pinhão", P_T, GM * 1.0, 26.0, 29.4, 1.75)
    pn2 = [pn, tube("canal", 1.95, 1.75, 29.4, 31.6, 0, 0, 28), gear("ponta", P_T, GM, 31.6, 34.0, 1.75)]
    put(multi(*[paint(o, M["latao"]) for o in pn2]), G_R, M["latao"], ex=(66, 0, 0), desc=f"Pinhão de latão de {P_T} dentes com canal para o garfo")
    fx0, fx1 = 29.6, 31.4
    ybody = [paint(prism("Garfo do pinhão", hull([(0, 11.5, 2.7), (0, 6.4, 2.0)], 48), fx0 - 0.6, fx1 + 0.8), M["branco"]),
             paint(prism("b2", hull([(0, -11.5, 2.7), (0, -6.4, 2.0)], 48), fx0 - 0.6, fx1 + 0.8), M["branco"]),
             paint(prism("b3", hull([(-1.4, 6.6, 1.5), (-3.6, 0, 1.7)], 40), fx0, fx1), M["branco"]),
             paint(prism("b4", hull([(-1.4, -6.6, 1.5), (-3.6, 0, 1.7)], 40), fx0, fx1), M["branco"]),
             paint(prism("b5", hull([(-3.6, 1.6, 1.0), (-11.5, 1.6, 0.8)], 40), fx0 + 0.3, fx1 - 0.3), M["branco"]),
             paint(prism("b6", hull([(-3.6, -1.6, 1.0), (-11.5, -1.6, 0.8)], 40), fx0 + 0.3, fx1 - 0.3), M["branco"])]
    for s in (1, -1):
        ybody.append(paint(cyl("botão", 0.85, fx1 + 0.7, fx1 + 1.1, 0, s * 7.3, 20), M["branco"]))
    for k, s in ((0, 1), (1, -1)):
        bool_cut(ybody[k], cyl("furo", 1.45, 20, 45, 0, s * 11.5, 28))
    for o in ybody[2:6]:
        bool_cut(o, cyl("berço", 2.45, 20, 45, 0, 0, 32))
    put(multi(ybody[0], *ybody[1:]), G_R, M["branco"], ex=(73, 0, 0), bevel=0.25, desc="Garfo de nylon branco: duas argolas nas colunas e berço no pinhão")
    for i, s in enumerate((1, -1)):
        put(helix(f"Mola do garfo {i+1}", 1.75, fx1 + 1.0, 34.2, 5, 0.2, 0, s * 11.5), G_R, M["inox"], ex=(80, 0, 0), desc="Mola que empurra o garfo de volta")

    put(multi(paint(tube("Colar interno do rolamento", 5.6, 4.15, 31.2, 42.0, CY, CZ, 48), M["cromo"]),
              paint(tube("aba", 7.0, 4.15, 31.0, 31.8, CY, CZ, 48), M["cromo"])), G_R, M["cromo"], ex=(84, 0, 0), bevel=0.15, desc="Luva de aço polido, pista do rolamento")
    rb = [paint(tube("Rolamento anti-reverso de roletes", 8.0, 7.1, 33.4, 41.4, CY, CZ, 56), M["inox"]),
          paint(tube("gaiola", 7.1, 6.5, 33.8, 41.0, CY, CZ, 48), M["branco"])]
    for k in range(12):
        a = math.tau * k / 12
        rb.append(paint(cyl("rolete", 0.55, 34.2, 40.6, CY + 6.2 * math.cos(a), CZ + 6.2 * math.sin(a), 12), M["cromo"]))
    put(multi(rb[0], *rb[1:]), G_R, M["inox"], ex=(94, 0, 0), desc="Rolamento de roletes que só gira para um lado")

    # ===== Tampa direita: copo azul de face plana com ressalto em ovo (FOTO e QUADRO por dentro) =====
    cov = lathe("Tampa lateral direita", [(RING, 0), (RING, R), (FACE_R - 1.3, R), (FACE_R - 0.35, R - 0.45), (FACE_R, R - 1.3), (FACE_R, 0)], 160)
    egg = lambda d: hull([(0, 0, 8.4 + d), (CY, CZ, 12.4 + d)], 120)
    def egg_solid(name, x0, x1, d0, d1, dm=None):
        rr = []
        for x_, d_ in ((x0, d0 + 0.25), (x0 + (x1 - x0) * 0.35, d0 * 0.55 + d1 * 0.45), (x1 - 0.6, d1), (x1, d1 - 0.6)):
            rr.append([(x_, y, z) for y, z in egg(d_)])
        m_ = min(len(q) for q in rr)
        return loft(name, [q[:m_] for q in rr])
    eg = egg_solid("ovo", FACE_R - 0.4, BULGE, 1.3, -0.4)
    def union(t, o):
        md = t.modifiers.new("u", "BOOLEAN"); md.operation = "UNION"; md.object = o; md.solver = "EXACT"
        bpy.context.view_layer.objects.active = t
        bpy.ops.object.modifier_apply(modifier=md.name)
        bpy.data.objects.remove(o, do_unlink=True)
    union(cov, eg)
    union(cov, cyl("gola", 9.6, BULGE - 0.5, 41.4, CY, CZ, 64))
    bool_cut(cov, lathe("oco", [(RING - 2, 0), (RING - 2, R - 0.65), (FACE_R - 1.4, R - 0.65), (FACE_R - 0.9, R - 1.3), (FACE_R - 0.9, 0)], 160))
    bool_cut(cov, egg_solid("oco do ovo", FACE_R - 1.4, BULGE - 0.9, 0.4, -1.3))
    bool_cut(cov, cyl("furo da manivela", 8.05, 30, 60, CY, CZ, 56))
    bool_cut(cov, cyl("furo do carretel", 4.0, 30, 60, 0, 0, 40))
    bool_cut(cov, box("recorte do botão", 7.0, 9.0, 12.0, (RING + 0.5, *polar(R, 216))))
    for r, a in ((27.0, 54), (26.5, 181), (26.5, 316), (17.3, 92), (17.3, 285)):
        y, z = polar(r, a)
        bool_cut(cov, cyl("f", 1.5, 30, 60, y, z, 20))
    bake(cov); paint(cov, M["azul"])
    extra = [paint(tube("ilhó do carretel", 4.6, 2.9, BULGE - 2.0, BULGE + 1.8, 0, 0, 40), M["cromo"])]
    extra.append(decal("etiqueta", FACE_R + 0.06, *polar(18.6, 134), 17.0, 8.5, 1, mat_img("Inscrição 5.3:1", "etiqueta_direita.png", 0.0, 0.5), ang=38))
    cov = multi(cov, *extra)
    put(cov, G_R, M["azul"], ex=(108, 0, 0), angle=30, desc="Copo azul anodizado de face plana, com ressalto em ovo e a inscrição 5.3:1 GEAR RATIO")
    for i, a in enumerate((92, 285)):
        y, z = polar(17.3, a)
        put(screw(f"Parafuso da tampa {i+1}", 2.3, 1.3, 0.85, 7.0, FACE_R, y, z, 1, "fenda"), G_R, M["cromo"], ex=(122, 0, 0), desc="Parafuso cromado de fenda")
    for i, a in enumerate((54, 316, 181)):
        y, z = polar(26.5, a)
        kb = paint(knurled(f"Parafuso recartilhado {i+1}", 2.75, FACE_R + 0.1, FACE_R + 6.0, y, z, 22, 0.16, 0.45), M["cromo"])
        sh = paint(cyl("haste", 1.2, RING + 1, FACE_R + 0.2, y, z, 16), M["inox"])
        fd = paint(box("fenda", 0.5, 4.2, 0.75, (FACE_R + 5.9, y, z)), M["furo"])
        put(multi(kb, sh, fd), G_R, M["cromo"], ex=(128, 0, 0), desc="Parafuso alto recartilhado, solta com os dedos e prende a tampa na armação")

    # botao de tensao, no centro da tampa
    put(cyl("Calço preto do botão de tensão", 3.4, BULGE + 4.7, BULGE + 5.4, 0, 0, 36), G_R, M["preto"], ex=(131, 0, 0))
    put(cyl("Calço branco de teflon", 3.4, BULGE + 4.1, BULGE + 4.6, 0, 0, 36), G_R, M["teflon"], ex=(125, 0, 0))
    kn = knurled("Botão de tensão do carretel", 5.7, BULGE + 0.3, BULGE + 7.6, 0, 0, 44, 0.18, 0.6)
    bool_cut(kn, cyl("oco", 4.7, BULGE - 1, BULGE + 5.5, 0, 0, 40))
    put(kn, G_R, M["cromo"], ex=(142, 0, 0), angle=25, desc="Copo cromado serrilhado que ajusta a folga do carretel")

    # freio por fora
    for i in range(2):
        put(tube(f"Arruela de freio {i+1}", 6.6, 4.15, 42.2 + i * 0.6, 42.65 + i * 0.6, CY, CZ, 48), G_R, M["inox"], ex=(124 + 6 * i, 0, 0))
    cone = [(43.5, 4.2), (44.8, 6.7), (45.2, 6.7), (43.9, 4.2)]
    put(lathe_at("Arruela de mola (curva)", cone, CY, CZ, 48), G_R, M["aco"], ex=(136, 0, 0), desc="Arruela curva que dá mola ao freio")

    # ===== Estrela: 5 bracos finos de ponta redonda e copo cromado no centro (QUADRO da estrela na mao) =====
    def star_outline(rt=25.0, tip=3.35, neck=2.15, hub=9.6):
        out = []
        for k in range(5):
            a = math.radians(99 + 72 * k)
            c, s_ = math.cos(a), math.sin(a)
            side = []
            # meia largura do braco ao longo do raio: larga no centro, fina no meio, redonda na ponta
            for rr in (9.2, 10.2, 11.4, 13.0, 15.0, 17.5, 20.0):
                t = min(1.0, (rr - 9.2) / 6.5)
                side.append((rr, neck + (5.0 - neck) * (1 - t) ** 2.2))
            pts_ = [(r_, -w_) for r_, w_ in side]
            for i in range(17):
                b = math.radians(-140 + 280 * i / 16)
                pts_.append((rt + tip * math.cos(b), tip * math.sin(b)))
            pts_ += [(r_, w_) for r_, w_ in side[::-1]]
            out += [(CY + r_ * c - w_ * s_, CZ + r_ * s_ + w_ * c) for r_, w_ in pts_]
        return out
    st = prism("Estrela de fricção", star_outline(), ST0, ST1)
    bool_cut(st, cyl("furo", 4.15, 40, 60, CY, CZ, 40))
    bake(st); paint(st, M["azul"])
    md = st.modifiers.new("b", "BEVEL"); md.width = 0.7; md.segments = 3; md.limit_method = "ANGLE"; md.angle_limit = math.radians(50)
    bpy.context.view_layer.objects.active = st
    bpy.ops.object.modifier_apply(modifier="b")
    cup = lathe_at("copo", [(ST0 + 0.4, 4.15), (ST0 + 0.4, 9.7), (ST0 - 0.6, 10.3), (42.2, 10.3), (41.9, 10.0), (41.9, 9.5), (43.4, 9.2), (49.0, 8.4),
                            (49.0, 6.0), (47.4, 5.6), (47.4, 4.15)], CY, CZ, 72)
    put(multi(st, paint(cup, M["cromo"])), G_R, M["azul"], ex=(152, 0, 0), desc="Estrela azul de 5 braços finos com copo cromado: regula o freio")
    d_part("Mola do clique da manivela", [(CY + y * math.cos(math.radians(ARM_ANG)) - z * math.sin(math.radians(ARM_ANG)),
                                            CZ + y * math.sin(math.radians(ARM_ANG)) + z * math.cos(math.radians(ARM_ANG)))
                                           for y, z in ((-7.4, -4.3), (7.4, -4.3), (8.0, -3.5), (8.0, 3.5), (7.4, 4.3), (-7.4, 4.3), (-8.0, 3.5), (-8.0, -3.5))],
           54.3, 54.9, M["inox"], (162, 0, 0), desc="Chapinha com furo de dois lados planos")

    # ===== Manivela: braco azul com 3 furos de cada lado (FOTO) =====
    H = ARM_HALF
    def half_w(t):
        a = abs(t)
        w = 7.4 if a < 6 else 7.4 + (3.6 - 7.4) * (a - 6) / (H - 6)
        return w
    up_, lo_ = [], []
    for i in range(61):
        t = -H + 2 * H * i / 60
        up_.append((t, half_w(t)))
    tipu = [(H + 3.6 * math.cos(b), 3.6 * math.sin(b)) for b in [math.radians(80 - 160 * i / 14) for i in range(15)]]
    ol = up_ + tipu + [(t, -w) for t, w in up_[::-1]] + [(-a, -b) for a, b in tipu]
    arm = prism("Manivela com duas manoplas", ol, ARM0, ARM1)
    for s in (-1, 1):
        for d, r in ((15.5, 1.9), (22.4, 1.5), (29.0, 1.05)):
            bool_cut(arm, cyl("furo", r, 50, 60, s * d, 0, 28))
    bool_cut(arm, prism("furo D", d_outline(4.05, 3.3, 0, 0, 0), 50, 60))
    orient(arm, CY, CZ, ARM_ANG)
    put(arm, G_R, M["azul"], ex=(172, 0, 0), bevel=0.55, desc="Braço azul com três furos de cada lado, cada vez menores")

    # manoplas em remo, com painel rebaixado nas duas faces e botao na ponta (FOTO)
    ST = [(0.00, 6.4, 5.2), (0.03, 8.0, 6.4), (0.12, 9.0, 7.0), (0.30, 9.9, 7.3), (0.50, 10.5, 7.3), (0.70, 10.9, 7.1), (0.86, 10.6, 6.6), (0.94, 9.6, 5.8), (0.985, 8.0, 4.7), (1.0, 6.6, 3.9)]
    K0 = 59.6
    for i, s in enumerate((-1, 1)):
        rr = []
        for f, w, h in ST:
            x_ = K0 + (KNOB1 - K0) * f
            sec = []
            for k in range(56):
                a = math.tau * k / 56
                c_, s_ = math.cos(a), math.sin(a)
                sec.append((x_, w * math.copysign(abs(c_) ** (2 / 2.9), c_), h * math.copysign(abs(s_) ** (2 / 2.9), s_)))
            rr.append(sec)
        kb = loft(f"Manopla {i+1}", rr)
        md = kb.modifiers.new("s", "SUBSURF"); md.levels = 1; md.render_levels = 1
        bpy.context.view_layer.objects.active = kb
        bpy.ops.object.modifier_apply(modifier="s")
        for up in (1, -1):
            pan = []
            for k in range(48):
                a = math.tau * k / 48
                c_, s_ = math.cos(a), math.sin(a)
                pan.append((K0 + 16.0 + 11.5 * math.copysign(abs(c_) ** 0.62, c_), (6.9 + 0.9 * c_) * math.copysign(abs(s_) ** 0.62, s_)))
            bm = bmesh.new()
            lo = [bm.verts.new((px, py, up * 6.15)) for px, py in pan]
            hi = [bm.verts.new((px, py, up * 12.0)) for px, py in pan]
            for k in range(48):
                bm.faces.new((lo[k], lo[(k + 1) % 48], hi[(k + 1) % 48], hi[k]))
            bm.faces.new(lo); bm.faces.new(hi)
            recalc(bm)
            bool_cut(kb, mesh_obj("painel", bm))
        bool_cut(kb, tube("anel", 3.9, 3.3, KNOB1 - 0.7, KNOB1 + 2, 0, 0, 40))
        ky, kz = CY + s * H * math.cos(math.radians(ARM_ANG)), CZ + s * H * math.sin(math.radians(ARM_ANG))
        orient(kb, ky, kz, 140)
        put(kb, G_R, M["borracha"], ex=(186, 0, 0), angle=40, desc="Manopla preta em forma de remo")
        post = [paint(lathe_at(f"Tampa da manopla {i+1}", [(ARM0 - 0.7, 0), (ARM0 - 0.7, 2.2), (ARM0, 2.6), (ARM1, 2.6), (ARM1, 3.6), (K0 + 0.4, 3.6), (K0 + 0.4, 0)], ky, kz, 32), M["cromo"]),
                paint(lathe_at("botão da ponta", [(KNOB1 - 1.0, 0), (KNOB1 - 1.0, 2.7), (KNOB1 + 0.25, 2.7), (KNOB1 + 0.5, 2.4), (KNOB1 + 0.5, 1.7), (KNOB1 + 0.1, 1.5), (KNOB1 + 0.1, 0)], ky, kz, 36), M["brilho"])]
        put(multi(*post), G_R, M["cromo"], ex=(186, 0, 0), desc="Pino e tampinha da manopla")

    # porca, trava e capa preta alta com medalhao (FOTO; VIDEO 0:40)
    put(tube("Arruela da porca", 5.9, 4.15, ARM1 + 0.05, ARM1 + 0.45, CY, CZ, 40), G_R, M["inox"], ex=(182, 0, 0))
    nut = prism("Porca sextavada", circle_pts(5.77, CY, CZ, 6, math.radians(ARM_ANG)), ARM1 + 0.5, ARM1 + 4.3)
    bool_cut(nut, cyl("furo", 3.75, 50, 70, CY, CZ, 36))
    put(nut, G_R, M["latao"], ex=(190, 0, 0), bevel=0.35, desc="Porca de latão, chave de 10 mm")
    ua, va = math.cos(math.radians(ARM_ANG)), math.sin(math.radians(ARM_ANG))
    put(screw("Parafuso trava da porca", 1.1, 0.6, 0.6, 2.4, ARM1, CY - 10.6 * ua, CZ - 10.6 * va, 1, "phillips"), G_R, M["inox"], ex=(196, 0, 0))
    LUG = 13.2
    ly, lz = CY + LUG * ua, CZ + LUG * va
    cup_ = loft("Capa decorativa da porca", [[(x_, CY + r_ * math.cos(math.tau * k / 72), CZ + r_ * math.sin(math.tau * k / 72)) for k in range(72)]
                                             for x_, r_ in ((ARM1 + 0.1, 8.9), (CAP1 - 2.4, 8.9), (CAP1 - 0.6, 8.6), (CAP1, 8.0))])
    lug = prism("aba", hull([(CY + 5 * ua, CZ + 5 * va, 5.6), (ly, lz, 3.6)], 64), ARM1 + 0.1, ARM1 + 4.6)
    bake(cup_)
    union(cup_, lug)
    bool_cut(cup_, cyl("oco", 6.9, 50, CAP1 - 1.2, CY, CZ, 48))
    bool_cut(cup_, cyl("furo do parafuso", 2.0, ARM1 + 2.4, 70, ly, lz, 32))
    bool_cut(cup_, cyl("passagem", 1.0, 50, 70, ly, lz, 20))
    bool_cut(cup_, cyl("assento", 7.35, CAP1 - 0.35, 70, CY, CZ, 64))
    bake(cup_); paint(cup_, M["brilho"])
    medal = paint(cyl("medalhão", 7.3, CAP1 - 0.5, CAP1 + 0.05, CY, CZ, 64), M["creme"])
    dec = decal("inscrição", CAP1 + 0.09, CY, CZ, 12.6, 12.6, 1, mat_img("Medalhão Marine Sports", "medalhao_marine.png", 0.0, 0.6), ang=0)
    put(multi(cup_, medal, dec), G_R, M["brilho"], ex=(204, 0, 0), angle=40, desc="Capa preta com o medalhão Marine Sports; a aba prende no braço")
    put(screw("Parafuso da capa", 1.8, 0.9, 0.8, 4.4, ARM1 + 2.4, ly, lz, 1, "phillips"), G_R, M["cromo"], ex=(212, 0, 0))

    # ===== Lado esquerdo (VIDEO 3:41 a 5:09; QUADRO da tampa por dentro) =====
    L0 = -HALF - 1.7
    arc = [polar(23.6, a) for a in range(20, 161, 5)] + [polar(12.5, a) for a in range(160, 19, -5)]
    moon = prism("Placa esquerda com trava de clique", arc, L0 - 0.9, L0)
    for a in (32, 148):
        bool_cut(moon, cyl("f", 1.2, -40, 0, *polar(18, a), 20))
    for a in (62, 118):
        w_ = box("rasgo", 10, 5.0, 2.6, (L0, *polar(18.5, a)))
        w_.rotation_euler = (math.radians(a + 90), 0, 0)
        bool_cut(moon, w_)
    put(moon, G_ARM, M["inox"], ex=(-14, 0, 0), bevel=0.15, desc="Chapa em meia-lua com a lingueta do clique")
    tr = prism("Trava de clique", hull([(0, 19.0, 1.9), (0, 9.6, 0.7)], 40), L0 - 2.0, L0 - 1.1)
    put(tr, G_ARM, M["aco"], ex=(-19, 0, 0), bevel=0.1, desc="Lingueta que faz o clique do carretel")
    put(helix("Mola do clique", 0.95, -4.0, 4.0, 11, 0.16), G_ARM, M["inox"], desc="Mola fina do clique")
    mc = done["Mola do clique"]
    mc.location = (L0 - 1.6, 5.8, 20.6)
    mc.rotation_euler = (0, 0, math.radians(90))
    mc["explodir"] = [-24.0, 0.0, 6.0]
    for i, a in enumerate((238, 316)):
        y, z = polar(26.5, a)
        put(tube(f"Espaçador preto {i+1}", 2.7, 1.25, -RING - 5.2, -HALF - 1.6, y, z, 28), G_ARM, M["preto"], ex=(-22, 0, 0), bevel=0.2, desc="Bucha preta no pino da coluna de baixo")
    B0, B1 = -RING - 7.3, -RING - 5.6
    tri = hull([(*polar(26.0, a), 3.9) for a in (54, 181, 316)], 120)
    br = prism("Ponte triangular esquerda", tri, B0, B1)
    for a in (54, 181, 316):
        bool_cut(br, cyl("f", 1.5, -50, 0, *polar(26.5, a), 20))
    # engrenagem intermediaria: roda grande no sem-fim, pinhao no carretel
    d1 = 0.76 * (12 + 32) / 2
    d2 = 0.6 * (23 + 10) / 2
    D = math.hypot(TY, TZ)
    ca = max(-1.0, min(1.0, (d1 * d1 + D * D - d2 * d2) / (2 * d1 * D)))
    ia = math.atan2(TZ, TY) - math.acos(ca)
    iy, iz = d1 * math.cos(ia), d1 * math.sin(ia)
    bool_cut(br, cyl("f", 3.2, -50, 0, 0, 0, 32))
    bake(br)
    brp = [paint(br, M["inox"]), paint(tube("copo do rolamento", 6.2, 3.0, B0 - 1.4, B1 + 0.8, 0, 0, 40), M["latao"]),
           paint(tube("rolamento", 3.1, 1.65, B0 - 0.8, B1 + 0.5, 0, 0, 32), M["cromo"]), paint(cyl("pino", 1.3, B1 - 0.2, -HALF - 1.6, iy, iz, 20), M["inox"])]
    put(multi(brp[0], *brp[1:]), G_L, M["inox"], ex=(-46, 0, 0), bevel=0.15, desc="Ponte triangular com rolamento em copo de latão")
    wheel = gear("Engrenagem branca intermediária", 32, 0.76, -RING - 4.1, -RING - 2.1, 1.35, iy, iz)
    hubg = gear("pinhão da intermediária", 23, 0.6, -RING - 2.2, -HALF - 3.0, 1.35, iy, iz)
    put(multi(paint(wheel, M["branco"]), paint(hubg, M["branco"])), G_L, M["branco"], ex=(-34, 0, 0), desc="Engrenagem branca dupla: leva o giro do carretel ao sem-fim do guia")
    lv = [polar(7.4, 150), polar(8.4, 172), polar(17, 168), polar(22.5, 158), polar(23.0, 150), polar(20.8, 149.5), polar(20.5, 154), polar(16, 160)]
    put(prism("Alavanca de desengate", lv, B1 + 0.9, B1 + 1.7), G_L, M["inox"], ex=(-40, 0, 0), bevel=0.15, desc="Braço de aço dobrado do desengate")

    # tampa esquerda: anel em volta e disco central rebaixado, tres parafusos em pocos
    XL = FACE_L
    outer = [(-RING, 0), (-RING, R), (XL + 2.0, R), (XL + 0.9, R - 0.35), (XL + 0.25, R - 1.1), (XL, R - 2.2),
             (XL, 19.6), (XL + 0.5, 18.4), (XL + 1.7, 17.2), (XL + 2.0, 16.0), (XL + 2.0, 0)]
    lc = lathe("Tampa lateral esquerda", outer, 160)
    bool_cut(lc, lathe("oco", [(-RING + 2, 0), (-RING + 2, R - 0.65), (XL + 2.4, R - 0.65), (XL + 1.0, R - 2.4), (XL + 0.9, 19.9), (XL + 2.4, 17.6), (XL + 2.9, 16.2), (XL + 2.9, 0)], 160))
    wells = []
    for a in (54, 181, 316):
        y, z = polar(26.0, a)
        bool_cut(lc, cyl("poço", 3.1, XL - 2, XL + 2.0, y, z, 32))
        wells.append(paint(tube("poço", 3.4, 1.4, XL + 1.7, XL + 2.5, y, z, 32), M["azul"]))
        wells.append(paint(tube("parede", 3.4, 3.05, XL + 0.05, XL + 2.0, y, z, 32), M["azul"]))
    ang_c = 127
    slot = box("fenda do alarme", 4.6, 13.5, 5.0, (XL + 5.2, *polar(R, ang_c)))
    slot.rotation_euler = (math.radians(ang_c - 90), 0, 0)
    bool_cut(lc, slot)
    bake(lc); paint(lc, M["azul"])
    def tab(x_, k):
        out = []
        for i in range(25):
            f = i / 24
            a = ang_c - 9.5 + 19 * f
            rr_ = R + (3.6 if 0.2 < f < 0.8 else 1.4) * k - (0.45 if (0.2 < f < 0.8 and i % 3 == 1) else 0)
            out.append((x_, *polar(rr_, a)))
        for i in range(24, -1, -1):
            out.append((x_, *polar(R - 1.6, ang_c - 9.5 + 19 * i / 24)))
        return out
    tb = paint(loft("botão do alarme", [tab(XL + 3.2, 0.8), tab(XL + 3.7, 1), tab(XL + 6.8, 1), tab(XL + 7.3, 0.8)]), M["preto"])
    dl = decal("Caster", XL + 1.93, 0, 0.5, 27.0, 13.5, -1, mat_img("Inscrição Caster", "etiqueta_esquerda.png", 0.0, 0.5))
    put(multi(lc, tb, dl, *wells), G_ARM, M["azul"], ex=(-66, 0, 0), angle=30, desc="Copo azul com disco central rebaixado, Caster HIGH ENDURANCE REEL e o botão preto do alarme")
    for i, a in enumerate((54, 181, 316)):
        y, z = polar(26.0, a)
        put(screw(f"Parafuso da tampa esquerda {i+1}", 2.3, 1.3, 1.0, 9.0, XL + 1.7, y, z, -1, "phillips"), G_ARM, M["cromo"], ex=(-82, 0, 0), desc="Parafuso Phillips cromado")


# ---------------------------------------------------------------- finalizacao
def finalize():
    root = bpy.data.objects.new("Carretilha_Caster400", None)
    bpy.context.scene.collection.objects.link(root)
    root.empty_display_size = 40
    for ob in bpy.data.objects:
        if ob is not root and ob.parent is None and ob.type in {"MESH", "EMPTY"}:
            ob.parent = root
    root.scale = (0.001, 0.001, 0.001)   # mm -> m: tamanho real no GLB
    sc = bpy.context.scene
    sc.unit_settings.system = "METRIC"
    sc.unit_settings.length_unit = "MILLIMETERS"
    sc["fonte_medidas"] = "Foto e quadros reais do video youtu.be/vEg7QTxI6fk; escala: tampa de 62 mm"
    return root


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = argv[argv.index("--out") + 1] if "--out" in argv else None
    clear()
    build()
    finalize()
    if out:
        bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath(out))
        print("SALVO", out)


if __name__ == "__main__":
    main()
