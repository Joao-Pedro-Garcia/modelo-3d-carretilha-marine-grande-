"""Carretilha Marine Sports Caster 400 3BI - modelo 3D no Blender (5.2+).

Como rodar (sem interface):
    blender -b --factory-startup -P blender/carretilha_caster400.py -- --out blender/carretilha_caster400.blend

Todas as medidas estao em milimetros na tabela MM abaixo. Nenhuma foi medida numa
carretilha real: vem de uma carretilha redonda da mesma classe (6500) e da ordem de
montagem do video https://youtu.be/Ejav1F5xTLA. Quando tiver a medida real, troque o
numero na tabela e rode de novo. O objeto raiz tem escala 0,001, entao o GLB sai em
metros, no tamanho real.

Eixos: X = eixo do carretel (+X = lado da manivela), Y = para a frente (lado do guia
de linha, ponta da vara), Z = para cima (o pe fica embaixo).
"""
import bpy
import bmesh
import math
import os
import sys
from mathutils import Vector, Matrix

# ---------------------------------------------------------------- medidas (mm)
MM = dict(
    # armacao
    placa_diam=54.0,          # placas laterais (esquerda e direita)
    placa_esp=3.0,
    vao_interno=34.0,         # distancia entre as placas, por dentro
    coluna_diam=4.0,          # colunas-guia de latao
    espacador_diam=6.0,       # espacadores pretos sobre as colunas
    coluna_raio=25.5,         # distancia das colunas ao eixo do carretel
    # tampas
    tampa_diam=60.0,
    tampa_esq_prof=9.0,
    tampa_dir_prof=15.0,
    # carretel
    carretel_flange_diam=40.0,
    carretel_tambor_diam=15.0,
    carretel_largura=32.0,
    linha_diam=34.0,          # carretel cheio, com folga ate a borda
    eixo_carretel_diam=3.0,
    # engrenagens (modulo 0,6: coroa 53 dentes x pinhao 10 dentes = 5,3:1)
    modulo=0.48,
    coroa_dentes=53,
    pinhao_dentes=10,
    coroa_esp=3.0,
    # manivela
    manivela_entre_manoplas=88.0,
    manopla_comp=28.0,
    manopla_diam=15.0,
    estrela_diam=46.0,
    estrela_esp=5.0,
    porca_chave=8.0,          # chave de boca de 7 mm
    eixo_manivela_diam=6.0,
    # guia de linha
    tubo_guia_diam=6.5,
    sem_fim_diam=3.5,
    # pe
    pe_comp=62.0,
    pe_larg=12.0,
    pe_altura=36.0,           # do eixo do carretel ate a face de baixo do pe
    # botao de tensao
    botao_tensao_diam=13.0,
)

HALF = MM["vao_interno"] / 2            # 23: face interna das placas
PL_E = HALF + MM["placa_esp"]           # 26: face externa das placas
CRANK_DIST = MM["modulo"] * (MM["coroa_dentes"] + MM["pinhao_dentes"]) / 2   # 17,3
K = MM["placa_diam"] / 70.0             # fator das formas desenhadas para a placa de 70 mm
CRANK_ANG = math.radians(245)           # eixo da manivela: atras e abaixo do carretel
CY, CZ = CRANK_DIST * math.cos(CRANK_ANG), CRANK_DIST * math.sin(CRANK_ANG)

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


def decal_cover(name, outer, side, radius, material, lift=0.08, rings=24, seg=72):
    """Inscricao que acompanha a curva da tampa (perfil x, r); side +1 direita, -1 esquerda."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    grid = []
    for i in range(rings + 1):
        r = radius * i / rings
        x = profile_x_at(outer, max(r, 0.01)) + side * lift
        row = []
        for j in range(seg if i else 1):
            a = math.tau * j / seg
            y, z = r * math.cos(a), r * math.sin(a)
            v = bm.verts.new((x, y, z))
            row.append((v, (0.5 + side * y / (2 * radius), 0.5 + z / (2 * radius))))
        grid.append(row)
    for i in range(1, rings + 1):
        prev, cur = grid[i - 1], grid[i]
        for j in range(seg):
            k = (j + 1) % seg
            quad = [cur[j], cur[k]] + ([prev[0]] if i == 1 else [prev[k], prev[j]])
            if side < 0:
                quad = quad[::-1]
            f = bm.faces.new([q[0] for q in quad])
            for l, q in zip(f.loops, quad):
                l[uv].uv = q[1]
    ob = mesh_obj(name, bm)
    ob.data.materials.append(material)
    return ob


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


def ratchet_outline(teeth, ro, ri, cy, cz):
    pts = []
    for i in range(teeth):
        a = i * math.tau / teeth
        b = (i + 0.85) * math.tau / teeth
        pts.append((cy + ri * math.cos(a), cz + ri * math.sin(a)))
        pts.append((cy + ro * math.cos(b), cz + ro * math.sin(b)))
    return pts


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


def profile_x_at(profile, r):
    """x da superficie externa de uma tampa (perfil x, r) no raio r."""
    best = None
    for (x0, r0), (x1, r1) in zip(profile, profile[1:]):
        if (r0 - r) * (r1 - r) <= 0 and r0 != r1:
            t = (r - r0) / (r1 - r0)
            x = x0 + t * (x1 - x0)
            if best is None or abs(x) > abs(best):
                best = x
    return best


def polar(r, ang_deg):
    a = math.radians(ang_deg)
    return r * math.cos(a), r * math.sin(a)


# ---------------------------------------------------------------- materiais
def materials():
    return dict(
        corpo=mat("Aluminio anodizado azul", (0.015, 0.075, 0.62), 0.85, 0.3, coat=0.6),
        cromo=mat("Aco cromado", (0.86, 0.86, 0.88), 1.0, 0.12),
        inox=mat("Aco inox escovado", (0.70, 0.70, 0.72), 1.0, 0.32),
        latao=mat("Latao", (0.86, 0.66, 0.32), 1.0, 0.28),
        bronze=mat("Bronze da coroa", (0.78, 0.50, 0.26), 1.0, 0.35),
        preto=mat("Plastico preto", (0.02, 0.02, 0.022), 0.0, 0.45),
        borracha=mat("Manopla preta fosca", (0.03, 0.03, 0.03), 0.0, 0.7),
        branco=mat("Nylon branco", (0.85, 0.84, 0.80), 0.0, 0.4),
        teflon=mat("Teflon", (0.95, 0.95, 0.93), 0.0, 0.55),
        carbono=mat("Fibra de carbono", (0.05, 0.05, 0.055), 0.2, 0.35),
        cobre=mat("Cobre", (0.85, 0.45, 0.30), 1.0, 0.3),
        linha=mat("Linha verde-limao", (0.32, 0.72, 0.04), 0.0, 0.3, coat=0.6),
        mola=mat("Aco mola azulado", (0.30, 0.34, 0.40), 1.0, 0.3),
        carretel=mat("Aluminio dourado do carretel", (0.80, 0.55, 0.18), 1.0, 0.22, coat=0.4),
    )


# ---------------------------------------------------------------- pecas
def build():
    M = materials()
    R_PL = MM["placa_diam"] / 2
    R_TP = MM["tampa_diam"] / 2

    # ===== Armacao ===========================================================
    g = "Armação"
    # placas laterais: disco com recorte para o carretel passar quando a tampa sai
    for side, nm in ((-1, "Placa esquerda com trava de clique"), (1, "Placa de suporte direita")):
        x0, x1 = (side * HALF, side * PL_E) if side > 0 else (side * PL_E, side * HALF)
        ob = tube(nm, R_PL, 6.0 if side < 0 else 4.0, x0, x1, seg=96)
        grp = g if side < 0 else "Lado direito (manivela)"
        finish(ob, grp, M["cromo"], bevel=0.35,
               desc="Placa lateral em aluminio, " + str(MM["placa_diam"]) + " mm")

    # colunas-guia de latao + espacadores pretos
    for i, ang in enumerate((158, 212)):
        y, z = polar(MM["coluna_raio"], ang)
        finish(cyl(f"Coluna-guia de latão {i+1}", MM["coluna_diam"] / 2, -PL_E + 0.5, PL_E - 0.5, y, z, 32),
               "Lado direito (manivela)", M["latao"], bevel=0.2)
        finish(tube(f"Espaçador preto {i+1}", MM["espacador_diam"] / 2, MM["coluna_diam"] / 2,
                    -HALF, HALF, y, z, 32), g, M["preto"], bevel=0.3)

    # barra inferior + pe
    bar = box("Barra do pé", 2 * HALF, 12, 2.5, (0, -2, -(R_PL + 0.4)))
    finish(bar, g, M["cromo"], bevel=0.6)
    stem_pts = [(-8, -R_PL + 1), (4, -R_PL + 1), (2.5, -MM["pe_altura"] + 2.5), (-6.5, -MM["pe_altura"] + 2.5)]
    finish(prism("Haste do pé", stem_pts, -4.5, 4.5), g, M["cromo"], bevel=0.8)
    L = MM["pe_comp"]
    foot = []
    for i in range(41):
        t = -L / 2 + L * i / 40
        foot.append((t - 2, -MM["pe_altura"] + 2.5 + 0.0016 * t * t))
    for i in range(40, -1, -1):
        t = -L / 2 + L * i / 40
        foot.append((t - 2, -MM["pe_altura"] + 0.0016 * t * t))
    ob = prism("Pé de fixação na vara", foot, -MM["pe_larg"] / 2, MM["pe_larg"] / 2)
    finish(ob, g, M["cromo"], bevel=1.0, desc="Pé curvo que encaixa no porta-carretilha")

    # guia de linha (levelwind)
    ty, tz = polar(R_PL - 2.6, -40)
    tg = tube("Tubo-guia ranhurado", MM["tubo_guia_diam"] / 2, MM["tubo_guia_diam"] / 2 - 0.8,
              -HALF, HALF, ty, tz, 40)
    bool_cut(tg, box("ranhura", 2 * HALF - 6, 2.2, 6, (0, ty, tz + 3)))
    finish(tg, g, M["cromo"], bevel=0.2)
    finish(cyl("Eixo sem-fim", MM["sem_fim_diam"] / 2, -PL_E - 2, PL_E - 0.5, ty, tz, 24),
           g, M["inox"], bevel=0.15)
    finish(tube("Bucha plástica do sem-fim", 3.2, MM["sem_fim_diam"] / 2, HALF, PL_E + 0.8, ty, tz, 24),
           g, M["branco"])
    # carro do guia: bloco em volta do tubo + olhal da linha
    cb = box("Carro do guia de linha", 8, 9, 10, (0, ty, tz + 1.2))
    bool_cut(cb, cyl("furo", MM["tubo_guia_diam"] / 2 + 0.2, -8, 8, ty, tz, 32))
    finish(cb, g, M["cromo"], bevel=1.6)
    eye = lathe("Olhal do guia (cerâmica)", [(-0.45, 3.0), (-0.45, 3.9), (0.45, 3.9), (0.45, 3.0)], 40)
    eye.rotation_euler = (0, math.radians(90), 0)
    eye.scale = (1.0, 1.25, 1.0)
    eye.location = (0, ty + 1.0, tz + 10.2)
    finish(eye, g, M["latao"], desc="Passador de arame dourado do guia de linha")
    finish(cyl("Tampa do pino-guia", 2.4, -1.2, 1.2, 0, 0, 24), g, M["cromo"])
    cap = bpy.data.objects["Tampa do pino-guia"]
    cap.rotation_euler = (0, math.radians(90), 0)
    cap.location = (0, ty - 4.5, tz + 3.2)
    for nm, x in (("Calço de aço", -PL_E - 0.6), ("Calço de latão", -PL_E - 1.3)):
        finish(tube(nm, 3.0, MM["sem_fim_diam"] / 2, x - 0.35, x + 0.35, ty, tz, 24), g,
               M["inox"] if "aço" in nm else M["latao"])
    finish(tube("Presilha E", 3.4, 1.4, -PL_E - 2.2, -PL_E - 1.7, ty, tz, 24), g, M["mola"])

    # apoio de polegar (barra curva sobre o carretel, atras)
    arc = []
    a0, a1 = math.radians(112), math.radians(138)
    for i in range(25):
        a = a0 + (a1 - a0) * i / 24
        arc.append(((R_PL + 2.5) * math.cos(a), (R_PL + 2.5) * math.sin(a)))
    for i in range(24, -1, -1):
        a = a0 + (a1 - a0) * i / 24
        arc.append((R_PL * math.cos(a), R_PL * math.sin(a)))
    thumb = prism("Apoio de polegar", arc, -HALF + 0.5, HALF - 0.5)
    finish(thumb, g, M["preto"], bevel=0.8, desc="Barra do polegar com a plaqueta CA200")
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    cols, rws = 12, 6
    rp = R_PL + 2.62
    vs = [[bm.verts.new((-9 + 18 * i / cols, rp * math.cos(math.radians(117 + 17 * j / rws)),
                         rp * math.sin(math.radians(117 + 17 * j / rws)))) for j in range(rws + 1)] for i in range(cols + 1)]
    for i in range(cols):
        for j in range(rws):
            f = bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                l[uvl].uv = (1 - a / cols, b / rws)
    plate = mesh_obj("plaqueta CA200", bm)
    plate.data.materials.append(mat_img("Plaqueta CA200", "plaqueta_ca200.png"))
    join_into(thumb, plate)

    # trava de clique + mola, por fora da placa esquerda
    lever = [(K * a, K * b) for a, b in [(-16, 20), (-4, 26), (-1, 24), (-13, 17)]]
    finish(prism("Trava de clique", lever, -PL_E - 1.2, -PL_E), g, M["inox"], bevel=0.2)
    finish(cyl("Mola do clique", 0.6, -PL_E - 1.0, -PL_E - 0.2, -8 * K, 23 * K, 12), g, M["mola"])
    mola = bpy.data.objects["Mola do clique"]
    mola.scale = (1, 1, 6)

    # ===== Ponte esquerda =====================================================
    g = "Ponte esquerda"
    tri = [(K * a, K * b) for a, b in [(0, 18), (-17, -12), (17, -12)]]
    rounded = []
    for i, (y, z) in enumerate(tri):
        for k in range(8):
            ang = math.atan2(z, y) - 0.9 + 1.8 * k / 7
            rounded.append((y * 0.82 + 3.2 * K * math.cos(ang), z * 0.82 + 3.2 * K * math.sin(ang)))
    finish(prism("Ponte triangular esquerda", rounded, -PL_E - 3.5, -PL_E - 2.0), g, M["inox"], bevel=0.3)
    gy, gz = polar(17 * K, -40)
    finish(gear("Engrenagem branca intermediária", 18, 0.6, -PL_E - 2.0, -PL_E - 0.4, 1.0, gy * 0.75, gz * 0.75),
           g, M["branco"])
    finish(prism("Alavanca de desengate", [(K * a, K * b) for a, b in [(4, -10), (14, -6), (13, -4), (3, -8)]], -PL_E - 4.4, -PL_E - 3.6),
           g, M["inox"], bevel=0.2)

    # ===== Tampa lateral esquerda ===========================================
    g = "Armação"
    d = MM["tampa_esq_prof"]
    x0 = -PL_E
    outer_l = [(x0, R_TP), (x0 - 0.2 * d, R_TP + 0.4), (x0 - 0.45 * d, R_TP - 0.6),
               (x0 - 0.7 * d, R_TP * 0.88), (x0 - 0.86 * d, R_TP * 0.72),
               (x0 - 0.96 * d, R_TP * 0.49), (x0 - d, R_TP * 0.21), (x0 - d, 0)]
    shell = outer_l + [(x0 - d + 1.4, 0), (x0 - d + 1.4, R_TP * 0.2), (x0 - 0.92 * d + 1.4, R_TP * 0.49),
                       (x0 - 0.8 * d + 1.2, R_TP * 0.72), (x0 - 0.62 * d + 1.1, R_TP * 0.87),
                       (x0 + 0.0, R_TP - 1.6)]
    lcov = lathe("Tampa lateral esquerda", list(reversed(shell)), 128)
    finish(lcov, g, M["corpo"], desc="Tampa azul: Caster HIGH ENDURANCE REEL, botão do alarme e 3 parafusos Phillips")
    # botao preto deslizante do alarme (clique), numa fenda no alto da tampa (video, 3:23)
    slot_x = profile_x_at(outer_l, R_TP - 3)
    slider = box("botao do alarme", 4.0, 9.0, 3.0, (slot_x - 1.2, 0, R_TP - 2.2))
    slider.data.materials.append(M["preto"])
    for k in range(-3, 4):
        rib = box("estria", 4.2, 0.6, 0.7, (slot_x - 1.2, k * 1.1, R_TP - 0.6))
        rib.data.materials.append(M["preto"])
        join_into(slider, rib)
    join_into(lcov, slider)
    join_into(lcov, decal_cover("inscricao esquerda", outer_l, -1, R_TP - 5, mat_img("Inscrição tampa esquerda", "etiqueta_esquerda.png")))
    # capa do mancal
    finish(lathe("Capa do mancal esquerdo", [(x0 - d + 0.2, 0), (x0 - d + 0.2, 4.2), (x0 - d - 0.9, 4.0),
                                             (x0 - d - 1.7, 2.9), (x0 - d - 2.0, 0)], 64), g, M["cromo"])
    for i, ang in enumerate((90, 210, 330)):
        y, z = polar(R_TP - 6.0, ang)
        xf = profile_x_at(outer_l, R_TP - 6.0)
        sc = screw(f"Parafuso da tampa esquerda {i+1}", 2.2, 1.2, 1.0, 6.0, xf, y, z, -1, "phillips")
        finish(sc, g, M["cromo"])

    # ===== Carretel ===========================================================
    g = "Carretel"
    W = MM["carretel_largura"] / 2
    RF, RT = MM["carretel_flange_diam"] / 2, MM["carretel_tambor_diam"] / 2
    sp = [(-W, 4.0), (-W, RF - 1.0), (-W + 0.5, RF), (-W + 1.6, RF), (-W + 2.0, RF - 1.0),
          (-W + 2.0, RT + 2), (-W + 4.0, RT), (W - 4.0, RT), (W - 2.0, RT + 2), (W - 2.0, RF - 1.0),
          (W - 1.6, RF), (W - 0.5, RF), (W, RF - 1.0), (W, 4.0)]
    finish(lathe("Carretel com linha", sp, 128), g, M["carretel"],
           desc=f"Carretel de aluminio, {MM['carretel_flange_diam']:.0f} mm de borda")
    RL = MM["linha_diam"] / 2
    lp = [(-W + 2.05, RT + 1.5), (-W + 2.05, RL), (0, RL - 1.2), (W - 2.05, RL), (W - 2.05, RT + 1.5)]
    finish(lathe("Linha enrolada", lp, 128), g, M["linha"], smooth_angle=80)
    finish(cyl("Eixo do carretel", MM["eixo_carretel_diam"] / 2, -PL_E - 1.0, PL_E + 11.0, 0, 0, 32),
           g, M["inox"], bevel=0.15)
    # freio centrifugo: pino transversal com duas sapatas
    cross = box("Pino das sapatas", 1.0, 11, 1.0, (-W - 1.2, 0, 0))
    finish(cross, g, M["inox"])
    for i, s in enumerate((-1, 1)):
        sh = lathe(f"Sapata de freio {i+1}", [(-1.6, 0), (-1.6, 1.6), (1.6, 1.6), (1.6, 0)], 24)
        sh.rotation_euler = (math.radians(90), 0, 0)
        sh.location = (-W - 1.2, s * 4.8, 0)
        sh.scale = (1, 1, 0.9)
        finish(sh, g, M["branco"])

    # ===== Lado direito (manivela): mecanismo interno =========================
    g = "Lado direito (manivela)"
    m = MM["modulo"]
    # pinhao no eixo do carretel
    finish(gear("Pinhão", MM["pinhao_dentes"], m, PL_E + 0.6, PL_E + 7.5, MM["eixo_carretel_diam"] / 2 + 0.1),
           g, M["latao"], bevel=0.0)
    # garfo do pinhao + molas
    yoke = [(-3.0, -7), (3.0, -7), (3.0, 7), (-3.0, 7)]
    yk = prism("Garfo do pinhão", yoke, PL_E + 3.5, PL_E + 5.0)
    bool_cut(yk, cyl("furo", 3.6, PL_E, PL_E + 8, 0, 0, 32))
    finish(yk, g, M["inox"], bevel=0.2)
    for i, s in enumerate((-1, 1)):
        sp_ = tube(f"Mola do garfo {i+1}", 0.9, 0.55, PL_E + 0.2, PL_E + 3.5, 0, s * 5.8, 16)
        finish(sp_, g, M["mola"])
    # came da embreagem + botao do polegar
    cam = [(14 * K * math.cos(a), 14 * K * math.sin(a)) for a in [math.radians(t) for t in range(40, 141, 10)]]
    cam += [(10 * K * math.cos(math.radians(t)), 10 * K * math.sin(math.radians(t))) for t in range(140, 39, -10)]
    finish(prism("Came da embreagem e botão do polegar", cam, PL_E, PL_E + 1.5), g, M["inox"], bevel=0.2)

    # eixo da manivela e pecas sobre ele (todas no eixo CY, CZ)
    R_SH = MM["eixo_manivela_diam"] / 2
    cat = prism("Catraca anti-reverso", ratchet_outline(15, 8.5, 6.8, CY, CZ), PL_E + 0.3, PL_E + 2.0)
    bool_cut(cat, cyl("furo", R_SH + 0.05, 0, 40, CY, CZ, 24))
    finish(cat, g, M["inox"])
    finish(tube("Arruela pequena do came", 4.5, R_SH + 0.05, PL_E + 2.0, PL_E + 2.4, CY, CZ, 32), g, M["inox"])
    gx0 = PL_E + 7.5 - MM["coroa_esp"] - 0.2
    finish(gear("Engrenagem principal (coroa)", MM["coroa_dentes"], m, gx0, gx0 + MM["coroa_esp"], R_SH + 0.05,
                CY, CZ, spokes=5), g, M["bronze"])
    x = gx0 + MM["coroa_esp"]
    finish(tube("Arruela de fricção de carbono", 9.0, R_SH + 0.05, x, x + 0.8, CY, CZ, 48), g, M["carbono"])
    finish(tube("Arruela de pressão chaveada", 9.0, R_SH + 0.05, x + 0.8, x + 1.4, CY, CZ, 48), g, M["inox"])
    # lingueta de retencao + parafuso + arruela de cobre
    py_, pz_ = CY + 10, CZ - 4
    finish(prism("Lingueta de retenção", [(py_ - 1, pz_ - 1), (py_ + 1.5, pz_ - 1), (CY + 8.2, CZ - 0.5),
                                          (py_ - 1, pz_ + 1.5)], PL_E + 0.3, PL_E + 2.0), g, M["inox"])
    finish(tube("Arruela de cobre", 2.4, 1.0, PL_E + 2.0, PL_E + 2.4, py_, pz_, 24), g, M["cobre"])
    finish(screw("Parafuso da lingueta", 2.0, 1.0, 1.0, 3.0, PL_E + 2.4, py_, pz_, 1, "fenda"), g, M["inox"])
    # buchas do carretel na placa
    for i, ang in enumerate((60, 300)):
        y, z = polar(7.0, ang)
        finish(screw(f"Parafuso da bucha {i+1}", 1.8, 1.0, 0.9, 3.0, PL_E, y, z, 1, "fenda"), g, M["inox"])
    # parafusos recartilhados que prendem o lado direito nas colunas
    for i, ang in enumerate((158, 212)):
        y, z = polar(MM["coluna_raio"], ang)
        kn = lathe_at(f"Parafuso recartilhado {i+1}", [(PL_E - 4, 0), (PL_E - 4, 1.3), (PL_E, 1.3), (PL_E, 3.2),
                                                       (PL_E + 2.2, 3.2), (PL_E + 2.6, 2.6), (PL_E + 2.6, 0)], y, z, 24)
        finish(kn, g, M["cromo"], smooth_angle=20)

    # ===== Tampa lateral direita ============================================
    d = MM["tampa_dir_prof"]
    x0 = PL_E
    outer_r = [(x0, R_TP), (x0 + 0.15 * d, R_TP + 0.4), (x0 + 0.35 * d, R_TP - 0.6),
               (x0 + 0.6 * d, R_TP * 0.88), (x0 + 0.8 * d, R_TP * 0.71),
               (x0 + 0.93 * d, R_TP * 0.47), (x0 + d, R_TP * 0.24), (x0 + d, 0)]
    shell = outer_r + [(x0 + d - 1.6, 0), (x0 + d - 1.6, R_TP * 0.22), (x0 + 0.9 * d - 1.4, R_TP * 0.47),
                       (x0 + 0.76 * d - 1.2, R_TP * 0.71), (x0 + 0.56 * d - 1.1, R_TP * 0.87),
                       (x0, R_TP - 1.6)]
    cover = lathe("Tampa lateral direita", shell, 128)
    # furo do eixo da manivela
    bool_cut(cover, cyl("furo", R_SH + 1.2, x0, x0 + d + 3, CY, CZ, 32))
    finish(cover, g, M["corpo"], desc="Tampa azul da manivela: 5.3:1 GEAR RATIO, 3 BEARING SYSTEM e logotipo Marine Sports")
    join_into(cover, decal_cover("inscricao direita", outer_r, 1, R_TP - 5, mat_img("Inscrição tampa direita", "etiqueta_direita.png")))
    xb = profile_x_at(outer_r, CRANK_DIST)
    finish(tube("Colar interno do rolamento", 5.0, R_SH + 0.05, xb - 6.0, xb - 3.0, CY, CZ, 32), g, M["inox"])
    finish(tube("Rolamento anti-reverso de roletes", 6.5, 5.0, xb - 6.0, xb - 1.0, CY, CZ, 32), g, M["inox"])
    boss = lathe_at("Ressalto do eixo da manivela", [(xb - 2.5, R_SH + 1.2), (xb - 2.5, 8.0), (xb + 0.8, 8.0),
                                                      (xb + 2.4, 7.0), (xb + 2.4, R_SH + 1.2)], CY, CZ, 48)
    finish(boss, g, M["corpo"])
    for i, ang in enumerate((100, 330)):
        y, z = polar(R_TP - 5.5, ang)
        xf = profile_x_at(outer_r, R_TP - 5.5)
        finish(screw(f"Parafuso da tampa {i+1}", 2.4, 1.3, 1.1, 6.0, xf, y, z, 1, "fenda"), g, M["cromo"])

    # botao de tensao do carretel (no centro da tampa direita)
    xt = x0 + d
    finish(tube("Calço preto do botão de tensão", 7.2, 2.2, xt, xt + 0.6, 0, 0, 48), g, M["preto"])
    finish(tube("Calço branco de teflon", 6.0, 2.2, xt + 0.6, xt + 1.0, 0, 0, 48), g, M["teflon"])
    rt = MM["botao_tensao_diam"] / 2
    knob = lathe("Botão de tensão do carretel", [(xt + 1.0, 0), (xt + 1.0, rt), (xt + 6.0, rt), (xt + 7.0, rt - 1.2),
                                                 (xt + 7.4, rt - 3.5), (xt + 7.4, 0)], 40)
    finish(knob, g, M["cromo"], smooth_angle=25, desc="Ajusta a tensão do carretel")

    # ===== manivela por fora =================================================
    x = xb + 2.4
    for i, nm in enumerate(("Arruela de freio 1", "Arruela de freio 2")):
        finish(tube(nm, 6.5, R_SH + 0.05, x + i * 0.6, x + i * 0.6 + 0.5, CY, CZ, 40), g, M["inox"])
    x += 1.2
    spring = lathe_at("Arruela de mola (curva)", [(x, R_SH + 0.05), (x + 0.4, 8.0), (x + 1.4, 8.0), (x + 1.0, R_SH + 0.05)],
                      CY, CZ, 48)
    finish(spring, g, M["mola"])
    x += 1.4
    # estrela de friccao
    rs = MM["estrela_diam"] / 2
    star = []
    for i in range(240):
        a = i * math.tau / 240
        k = (math.cos(5 * a) + 1) / 2
        star.append((CY + (8.5 + (rs - 8.5) * k ** 2.2) * math.cos(a), CZ + (8.5 + (rs - 8.5) * k ** 2.2) * math.sin(a)))
    st = prism("Estrela de fricção", star, x, x + MM["estrela_esp"])
    bool_cut(st, cyl("furo", R_SH + 0.05, x - 1, x + 8, CY, CZ, 32))
    finish(st, g, M["corpo"], bevel=0.8, desc="Estrela azul de 5 braços com cubo de latão: ajusta o freio")
    hub = tube("cubo da estrela", 6.5, R_SH + 0.05, x - 0.3, x + MM["estrela_esp"] + 1.2, CY, CZ, 40)
    hub.data.materials.append(M["latao"])
    join_into(st, hub)
    x += MM["estrela_esp"]
    finish(tube("Mola do clique da manivela", 3.8, R_SH + 0.05, x, x + 1.5, CY, CZ, 24), g, M["mola"])
    x += 1.5
    # braco da manivela
    half = MM["manivela_entre_manoplas"] / 2
    pts_top, pts_bot = [], []
    n = 80
    for i in range(n + 1):
        t = -half - 6 + (2 * half + 12) * i / n
        at = abs(t)
        body = 9.5 - 5.0 * min(at / (half - 6), 1.0) ** 0.9
        cap = math.sqrt(max(0.0, 6.0 ** 2 - (at - half) ** 2)) if at > half - 6 else 0
        w = max(body if at <= half else 0, cap, 0.01)
        pts_top.append((t, w))
        pts_bot.append((t, -w))
    rot = math.radians(15)
    outline = []
    for t, w in pts_top + list(reversed(pts_bot)):
        outline.append((CY + t * math.cos(rot) - w * math.sin(rot), CZ + t * math.sin(rot) + w * math.cos(rot)))
    arm = prism("Manivela com duas manoplas", outline, x, x + 3.0)
    for s_ in (-1, 1):                      # 3 furos de alivio de cada lado, cada vez menores
        for t_, r_ in ((14.0, 3.0), (22.5, 2.4), (30.0, 1.8)):
            bool_cut(arm, cyl("furo", r_, x - 1, x + 4, CY + s_ * t_ * math.cos(rot), CZ + s_ * t_ * math.sin(rot), 28))
    finish(arm, g, M["corpo"], bevel=0.7, desc=f"Braço azul de {MM['manivela_entre_manoplas']:.0f} mm entre manoplas, 3 furos de cada lado")
    xa = x + 3.0
    # manoplas
    rk = MM["manopla_diam"] / 2
    Lk = MM["manopla_comp"]
    for i, s in enumerate((-1, 1)):
        ky, kz = CY + s * half * math.cos(rot), CZ + s * half * math.sin(rot)
        kp = [(xa, 0), (xa, 3.2), (xa + 1.5, 3.2), (xa + 2.0, rk * 0.75), (xa + 0.35 * Lk, rk),
              (xa + 0.75 * Lk, rk * 0.97), (xa + Lk - 1.5, rk * 0.8), (xa + Lk, rk * 0.45), (xa + Lk, 0)]
        finish(lathe_at(f"Manopla {i+1}", kp, ky, kz, 48), g, M["borracha"], smooth_angle=50)
        finish(lathe_at(f"Tampa da manopla {i+1}", [(xa + Lk - 0.1, 0), (xa + Lk - 0.1, rk * 0.45),
                                                     (xa + Lk + 0.5, rk * 0.35), (xa + Lk + 0.6, 0)], ky, kz, 32),
               g, M["cromo"])
    # eixo de latao: da placa ate dentro da porca (termina escondido pela capa)
    finish(cyl("Eixo de latão da manivela", R_SH, PL_E - 2.5, xa + 4.4, CY, CZ, 32), g, M["latao"], bevel=0.2)
    # arruela + porca + trava + capa
    finish(tube("Arruela da porca", 4.6, R_SH + 0.05, xa, xa + 0.6, CY, CZ, 32), g, M["inox"])
    nut = tube("Porca sextavada", MM["porca_chave"] / math.sqrt(3), R_SH, xa + 0.6, xa + 4.6, CY, CZ, 6)
    finish(nut, g, M["inox"], bevel=0.2)
    finish(screw("Parafuso trava da porca", 1.2, 0.8, 0.8, 3.0, xa + 4.6, CY + 6.5, CZ, 1, "fenda"), g, M["inox"])
    # gota: circulo de 7 mm sobre a porca e aba ate o parafuso, ao longo do braco
    tab = 13.0
    drop = []
    for i in range(64):
        a = math.tau * i / 64
        drop.append((7.0 * math.cos(a), 7.0 * math.sin(a)))
    tear = []
    for i in range(121):
        a = math.tau * i / 120
        r0 = 7.0
        # contorno da gota: raio 7 no centro, afina ate 3,2 na ponta da aba
        c, s_ = math.cos(a), math.sin(a)
        along = max(0.0, c)
        rr = r0 * (1 - along ** 3) + (tab + 3.2) * along ** 3
        w = r0 * (1 - along) + 3.2 * along
        tear.append((rr * c, w * s_ if along > 0 else r0 * s_))
    outline_c = [(CY + px * math.cos(rot) - py * math.sin(rot), CZ + px * math.sin(rot) + py * math.cos(rot)) for px, py in tear]
    capp = prism("Capa decorativa da porca", outline_c, xa + 0.6, xa + 5.0)
    finish(capp, g, M["preto"], bevel=0.8, desc="Capa preta em gota com a plaqueta dourada MARINE SPORTS")
    # plaqueta oval dourada
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    c0 = bm.verts.new((xa + 5.06, CY, CZ))
    ring_ = []
    for i in range(48):
        a = math.tau * i / 48
        py, pz = 5.6 * math.cos(a), 4.2 * math.sin(a)
        ring_.append((bm.verts.new((xa + 5.06, CY + py * math.cos(rot) - pz * math.sin(rot), CZ + py * math.sin(rot) + pz * math.cos(rot))),
                      (0.5 + 0.5 * math.cos(a), 0.5 + 0.5 * math.sin(a))))
    for i in range(48):
        a_, b_ = ring_[i], ring_[(i + 1) % 48]
        f = bm.faces.new((c0, a_[0], b_[0]))
        for l, t_ in zip(f.loops, ((0.5, 0.5), a_[1], b_[1])):
            l[uvl].uv = t_
    med = mesh_obj("plaqueta MARINE SPORTS", bm)
    med.data.materials.append(mat_img("Plaqueta MARINE SPORTS", "plaqueta_marine.png", metal=0.8, rough=0.25))
    join_into(capp, med)
    finish(screw("Parafuso da capa", 1.4, 0.7, 0.7, 2.5, xa + 5.0, CY + tab * math.cos(rot), CZ + tab * math.sin(rot), 1, "phillips"),
           g, M["cromo"])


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
    sc["fonte_medidas"] = "Cores, pecas, inscricoes e proporcoes do video youtu.be/vEg7QTxI6fk; mm estimados"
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
