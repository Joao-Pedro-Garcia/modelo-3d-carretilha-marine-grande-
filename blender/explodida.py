"""Vista explodida e mecanismo por dentro, para conferir as pecas.
    blender -b arquivo.blend -P blender/explodida.py -- saida.png modo [amostras]
modo: explodida | direita (sem a tampa direita) | esquerda (sem a tampa esquerda)"""
import bpy, sys
from mathutils import Vector
a = sys.argv[sys.argv.index("--") + 1:]; out, mode, smp = a[0], a[1], int(a[2]) if len(a) > 2 else 16
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = smp; sc.cycles.use_denoising = True
sc.render.threads_mode = "FIXED"; sc.render.threads = 2
sc.view_settings.view_transform = "Standard"
w = bpy.data.worlds.new("w"); sc.world = w; b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (.80, .82, .85, 1); b.inputs[1].default_value = .55
for loc, e in (((.3, .4, .5), 9), ((-.35, .3, .2), 5), ((.4, -.2, .1), 4)):
    l = bpy.data.lights.new("a", "AREA"); l.size = .15; l.energy = e; o = bpy.data.objects.new("a", l); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
RIGHT = ("Tampa lateral direita", "Parafuso da tampa 1", "Parafuso da tampa 2", "Parafuso recart", "Calço preto", "Calço branco", "Botão de tens", "Arruela de freio", "Arruela de mola",
         "Estrela", "Mola do clique da man", "Manivela", "Manopla", "Tampa da man", "Arruela da porca", "Porca", "Parafuso trava", "Capa", "Parafuso da capa")
for o in list(bpy.data.objects):
    if o.type != "MESH": continue
    if mode == "explodida" and "explodir" in o: o.location += Vector(o["explodir"])
    if mode == "direita" and o.name.startswith(RIGHT + ("Colar", "Rolamento")): o.hide_render = True
    if mode == "esquerda" and o.name.startswith(("Tampa lateral esq", "Parafuso da tampa esq", "Ponte")): o.hide_render = True
cd = bpy.data.cameras.new("c"); c = bpy.data.objects.new("c", cd); sc.collection.objects.link(c); sc.camera = c; cd.clip_start = .005
if mode == "explodida":
    sc.render.resolution_x, sc.render.resolution_y = 1700, 640; t = Vector((.098, 0, 0)); v = Vector((.10, .52, .24)); cd.lens = 50
else:
    s = 1 if mode == "direita" else -1
    sc.render.resolution_x, sc.render.resolution_y = 900, 800; t = Vector((s * .025, .002, 0)); v = Vector((s * .19, .07, .07)); cd.lens = 80
c.location = t + v; c.rotation_euler = (-v).to_track_quat("-Z", "Y").to_euler()
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
