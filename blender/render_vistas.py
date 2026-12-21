"""Renderiza vistas de conferencia da carretilha.

    blender -b blender/carretilha_caster400.blend -P blender/render_vistas.py -- --out renders --samples 48
Opcional: --explodir 1 (afasta as pecas ao longo do eixo X para ver o interior),
          --sem-tampas 1 (esconde as tampas laterais).
"""
import bpy
import math
import os
import sys
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default


OUT = os.path.abspath(arg("--out", "renders"))
SAMPLES = arg("--samples", 48)
RES = arg("--res", 1100)
EXPLODE = arg("--explodir", 0)
NO_COVERS = arg("--sem-tampas", 0)
PREFIX = arg("--prefixo", "")
os.makedirs(OUT, exist_ok=True)

sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.render.resolution_x = RES
sc.render.resolution_y = int(RES * 0.75)
sc.render.film_transparent = False
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"

# mundo: estudio cinza claro
world = bpy.data.worlds.new("Estudio")
sc.world = world
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.62, 0.64, 0.68, 1)
bg.inputs["Strength"].default_value = 0.35


def area(name, loc, size, energy, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, "AREA")
    ld.size = size
    ld.energy = energy
    ld.color = color
    ob = bpy.data.objects.new(name, ld)
    sc.collection.objects.link(ob)
    ob.location = loc
    d = Vector((0, 0, 0)) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return ob


area("Luz principal", (0.25, 0.30, 0.35), 0.25, 7)
area("Luz de preenchimento", (-0.30, 0.20, 0.10), 0.35, 3, (0.9, 0.95, 1.0))
area("Luz de recorte", (0.0, -0.35, 0.25), 0.2, 5)

# chao
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, -0.0475))
floor = bpy.context.object
fm = bpy.data.materials.new("Chao")
fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.55, 0.56, 0.58, 1)
fm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.6
floor.data.materials.append(fm)

if NO_COVERS:
    for ob in bpy.data.objects:
        if ob.name.startswith(("Tampa lateral", "Parafuso da tampa", "Capa do mancal", "Ressalto do eixo")):
            ob.hide_render = True

if EXPLODE:
    # afasta cada peca ao longo do eixo X proporcionalmente a distancia do centro
    # (o objeto raiz tem escala 0,001: os valores estao em mm)
    for ob in bpy.data.objects:
        if ob.type != "MESH" or ob == floor:
            continue
        cx = sum((ob.matrix_world @ Vector(c)).x for c in ob.bound_box) / 8 * 1000
        if ob.get("conjunto") == "Carretel" and abs(cx) < 20:
            ob.location.y -= 70          # carretel sai pela frente
            continue
        if abs(cx) > 20:
            sgn = 1 if cx > 0 else -1
            extra = 12 if ob.name.startswith(("Tampa lateral", "Parafuso da tampa", "Capa do mancal",
                                               "Ressalto", "Colar interno", "Rolamento")) else 0
            ob.location.x += sgn * ((abs(cx) - 20) * 2.2 + extra)
    floor.hide_render = True

cam_data = bpy.data.cameras.new("Camera")
cam_data.lens = 85
cam_data.clip_start = 0.005
cam = bpy.data.objects.new("Camera", cam_data)
sc.collection.objects.link(cam)
sc.camera = cam
target = Vector((0.012 if not EXPLODE else 0.03, 0, -0.004))

VIEWS = {
    "34_manivela": (0.24, 0.20, 0.13),
    "34_esquerda": (-0.24, 0.20, 0.12),
    "frente": (0.0, 0.34, 0.02),
    "lado_manivela": (0.36, 0.0, 0.0),
    "cima": (0.0, 0.02, 0.36),
    "tras": (0.06, -0.33, 0.08),
}
if EXPLODE:
    VIEWS = {"explodida": (0.20, 0.36, 0.16), "explodida_cima": (0.05, 0.06, 0.45)}

for name, pos in VIEWS.items():
    cam.location = Vector(pos) + target
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    if EXPLODE:
        cam_data.lens = 45
    sc.render.filepath = os.path.join(OUT, f"{PREFIX}{name}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDER", sc.render.filepath)
