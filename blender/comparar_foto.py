"""Renderiza pela camera calculada da foto de referencia, para comparar lado a lado.

    blender -b blender/carretilha_caster400.blend -P blender/comparar_foto.py -- saida.png [amostras] [camera]
A foto mostra a versao de manivela do outro lado, entao a imagem renderizada precisa ser espelhada.
camera: foto (padrao) ou "x,y,z" em mm, olhando para o centro.
"""
import bpy, math, sys
from mathutils import Matrix, Vector
a = sys.argv[sys.argv.index("--") + 1:]
out, samples, view = a[0], int(a[1]) if len(a) > 1 else 24, a[2] if len(a) > 2 else "foto"
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = samples; sc.cycles.use_denoising = True
sc.render.threads_mode = "FIXED"; sc.render.threads = 2
sc.render.resolution_x, sc.render.resolution_y = 960, 720
sc.view_settings.view_transform = "Standard"
w = bpy.data.worlds.new("Estudio branco"); sc.world = w; nt = w.node_tree
bg = nt.nodes["Background"]
# fundo branco para a camera e estudio com faixas claras e escuras para os reflexos
tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); ramp = nt.nodes.new("ShaderNodeValToRGB")
nt.links.new(tc.outputs["Generated"], sep.inputs[0]); nt.links.new(sep.outputs["Z"], ramp.inputs[0])
el = ramp.color_ramp.elements
el[0].position, el[0].color = 0.0, (0.55, 0.55, 0.57, 1)
el[1].position, el[1].color = 1.0, (1.0, 1.0, 1.0, 1)
for p_, c in ((0.18, 0.08), (0.36, 0.30), (0.46, 0.95), (0.66, 0.42), (0.82, 1.15)):
    e = el.new(p_); e.color = (c, c, c * 1.02, 1)
nt.links.new(ramp.outputs[0], bg.inputs["Color"]); bg.inputs["Strength"].default_value = 0.95
sc.render.film_transparent = True
for loc, size, en in (((0.25, 0.35, 0.40), 0.25, 5.0), ((-0.30, 0.25, 0.25), 0.3, 2.5), ((0.35, -0.1, 0.1), 0.2, 2.0)):
    ld = bpy.data.lights.new("a", "AREA"); ld.size = size; ld.energy = en
    lo = bpy.data.objects.new("a", ld); sc.collection.objects.link(lo); lo.location = loc
    lo.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
cd = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", cd); sc.collection.objects.link(cam); sc.camera = cam
cd.clip_start = 0.005
if view == "foto":
    # rotacao mundo->camera (vetor de rotacao), posicao e distancia focal em pixels de 480 x 360: ajuste pelos circulos da foto
    ROT, POS, F, OFF, DX = (-139.276638, -614.457292, 162.846119), (1.913, -18.733, 498.187), 1271.19, -24.72, 28.6
    th = Vector(ROT).length
    Rwc = Matrix.Rotation(th, 3, Vector(ROT) / th)
    G = Matrix.Rotation(math.radians(OFF), 3, "X")
    c = G @ (-(Rwc.transposed() @ Vector(POS))) + Vector((DX, 0, 0))
    Rcw = G @ Rwc.transposed() @ Matrix(((1, 0, 0), (0, -1, 0), (0, 0, -1)))
    cam.matrix_world = Matrix.Translation(c * 0.001) @ Rcw.to_4x4()
    cd.lens = F / 480 * 36
else:
    v = Vector([float(k) for k in view.split(",")]) * 0.001
    t = Vector((0.022, 0, 0)) if abs(v.x) < 0.2 else Vector((0, 0.003, 0))
    cam.location = v + t; cam.rotation_euler = (-v).to_track_quat("-Z", "Y").to_euler(); cd.lens = 85
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
