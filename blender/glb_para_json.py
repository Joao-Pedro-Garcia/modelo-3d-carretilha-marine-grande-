"""Converte o GLB em glTF JSON com os dados embutidos (o servidor de artefatos nao serve .glb).

    python3 blender/glb_para_json.py export/carretilha_caster400.glb artifact/carretilha.json
"""
import base64, json, struct, sys
src, dst = sys.argv[1], sys.argv[2]
b = open(src, "rb").read()
assert b[:4] == b"glTF"
off, js, binc = 12, None, b""
while off < len(b):
    ln, typ = struct.unpack_from("<I4s", b, off)
    data = b[off + 8: off + 8 + ln]
    off += 8 + ln
    if typ == b"JSON":
        js = json.loads(data)
    elif typ == b"BIN\x00":
        binc = data
js["buffers"][0]["uri"] = "data:application/octet-stream;base64," + base64.b64encode(binc).decode()
json.dump(js, open(dst, "w"), separators=(",", ":"))
print(dst, len(js["nodes"]), "nos")
