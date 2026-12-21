"""Exporta o GLB e confere: tamanho total em mm, contagem de pecas e triangulos.

    blender -b blender/carretilha_caster400.blend -P blender/exportar_glb.py -- export/carretilha_caster400.glb
"""
import bpy, bmesh, sys, json, os
from mathutils import Vector

out = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
os.makedirs(os.path.dirname(out), exist_ok=True)

def bbox_mm(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    lo = [min(p[i] for p in pts) for i in range(3)]
    hi = [max(p[i] for p in pts) for i in range(3)]
    return [round((hi[i] - lo[i]) * 1000, 1) for i in range(3)]

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
dg = bpy.context.evaluated_depsgraph_get()
tris, open_edges = 0, {}
for o in meshes:
    me = o.evaluated_get(dg).to_mesh()
    bm = bmesh.new(); bm.from_mesh(me)
    tris += sum(len(f.verts) - 2 for f in bm.faces)
    n = sum(1 for e in bm.edges if not e.is_manifold)
    if n: open_edges[o.name] = n
    bm.free(); o.evaluated_get(dg).to_mesh_clear()
src = {"pecas": len(meshes), "triangulos": tris, "tamanho_mm_XYZ": bbox_mm(meshes), "arestas_abertas": open_edges}

bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_apply=True,
                          export_extras=True, export_yup=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=out)
imp = [o for o in bpy.data.objects if o.type == "MESH"]
print("CONFERENCIA", json.dumps({"origem": src, "glb": {"pecas": len(imp), "tamanho_mm_XYZ": bbox_mm(imp),
      "kb": os.path.getsize(out) // 1024}}, ensure_ascii=False, indent=1))
