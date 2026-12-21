"""Gera as texturas das etiquetas (rode com o python do sistema, que tem Pillow).

    python3 blender/texturas.py
Textos e cores como aparecem no video: tampas azuis com letras brancas, medalhao dourado MS.
"""
import math
import os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "texturas")
os.makedirs(OUT, exist_ok=True)
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
if not os.path.exists(BOLD):
    BOLD = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"


def font(size):
    return ImageFont.truetype(BOLD, size)


def plate(lines, name):
    w = 1024
    c = w / 2
    img = Image.new("RGB", (w, w), "#1d55e0")
    px = img.load()
    # gradiente radial (centro claro deslocado para cima e esquerda), como a tampa anodizada
    cx, cy = c * 0.7, c * 0.6
    for y in range(w):
        for x in range(w):
            t = min(1.0, max(0.0, (math.hypot(x - cx, y - cy) - 40) / (c - 40)))
            a, b = (0x3d, 0x74, 0xf2), (0x12, 0x3a, 0xa8)
            px[x, y] = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
    d = ImageDraw.Draw(img, "RGBA")
    for r in range(40, int(c), 6):
        col = (255, 255, 255, 8) if r % 12 else (0, 0, 0, 16)
        d.ellipse((c - r, c - r, c + r, c + r), outline=col)
    for txt, y, size, x in lines:
        f = font(size)
        d.text((x if x is not None else c, y), txt, font=f, fill="#f2f5fa", anchor="ms")
    img.save(os.path.join(OUT, name))


plate([("MARINE SPORTS", 200, 56, None), ("CASTER 400", 335, 120, None),
       ("5.3:1  GEAR RATIO", 690, 34, 770), ("3 BEARING SYSTEM", 740, 34, 770)], "etiqueta_direita.png")
plate([("Caster", 470, 150, None), ("HIGH ENDURANCE REEL", 560, 54, None)], "etiqueta_esquerda.png")

# medalhao MS da capa da porca
m = Image.new("RGB", (256, 256), "#111111")
d = ImageDraw.Draw(m)
d.ellipse((128 - 92, 128 - 92, 128 + 92, 128 + 92), fill="#e0b542")
d.text((128, 150), "MS", font=font(64), fill="#111111", anchor="ms")
m.save(os.path.join(OUT, "medalhao.png"))

# capa do apoio de polegar: faixas e a inscricao CA200 3B+1 de lado
h = Image.new("RGB", (128, 512), "#121316")
d = ImageDraw.Draw(h)
for y in range(0, 512, 10):
    d.rectangle((0, y, 128, y + 4), fill="#1b1d21")
t = Image.new("RGBA", (512, 128), (0, 0, 0, 0))
ImageDraw.Draw(t).text((256, 80), "CA200  3B+1", font=font(46), fill="#e9ecf1", anchor="ms")
t = t.rotate(90, expand=True)
h.paste(t, (0, 0), t)
h.save(os.path.join(OUT, "apoio_polegar.png"))
print("texturas em", OUT)
