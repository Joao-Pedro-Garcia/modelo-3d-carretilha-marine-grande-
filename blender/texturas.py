"""Inscricoes vistas na foto e no video (python do sistema, com Pillow): python3 blender/texturas.py

Fundo transparente: a cor da peca aparece por baixo das letras.
"""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "texturas")
os.makedirs(OUT, exist_ok=True)
INTER = "/usr/share/fonts/opentype/inter/"
FREE = "/usr/share/fonts/truetype/freefont/"
ITALIC = INTER + "Inter-SemiBoldItalic.otf"
BOLD, OBL = FREE + "FreeSansBold.ttf", FREE + "FreeSansBoldOblique.ttf"
PRATA = (226, 231, 238, 255)


def novo(w, h):
    im = Image.new("RGBA", (w, h), PRATA[:3] + (0,))
    return im, ImageDraw.Draw(im)


def linha(d, xy, txt, path, size, larg=None, fill=PRATA, anchor="ms"):
    f = ImageFont.truetype(path, size)
    while larg and d.textlength(txt, font=f) > larg:
        size -= 2
        f = ImageFont.truetype(path, size)
    d.text(xy, txt, font=f, fill=fill, anchor=anchor)


# tampa direita: 5.3:1 grande e duas linhas pequenas (foto da capa)
im, d = novo(1024, 512)
linha(d, (512, 270), "5.3:1", ITALIC, 300, 760)
linha(d, (512, 365), "GEAR RATIO", OBL, 84, 700)
linha(d, (512, 455), "3 BEARING SYSTEM", OBL, 84, 760)
im.save(os.path.join(OUT, "etiqueta_direita.png"))

# tampa esquerda: Caster / HIGH ENDURANCE REEL (video, 2:59)
im, d = novo(1024, 512)
linha(d, (512, 290), "Caster", ITALIC, 290, 900)
linha(d, (512, 400), "HIGH ENDURANCE REEL", BOLD, 80, 860)
im.save(os.path.join(OUT, "etiqueta_esquerda.png"))

# emblema oval preto CA400, com faixa clara embaixo e o rabo de peixe no canto (foto da capa)
W, H = 1024, 358
im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
d.ellipse((2, 2, W - 2, H - 2), fill=(6, 6, 8, 255), outline=(60, 62, 66, 255), width=8)
linha(d, (W // 2 - 10, 222), "CA400", ITALIC, 260, 760)
d.polygon([(250, 246), (790, 246), (872, 200), (858, 262), (740, 292), (320, 288)], fill=(96, 100, 106, 255))
linha(d, (W // 2 - 10, 281), "MARINE SPORTS", BOLD, 36, 420, fill=(12, 12, 14, 255))
im.save(os.path.join(OUT, "emblema_ca400.png"))

# medalhao da capa da porca: Marine Sports gravado em tom sobre tom (foto e video, 0:40)
im = Image.new("RGBA", (512, 512), (120, 84, 40, 0))
d = ImageDraw.Draw(im)
TOM = (150, 112, 62, 235)
for k in range(3):      # ondas
    pts = [(80 + i * 8, 335 + k * 26 + (9 if (i // 4) % 2 else -9) * (1 - abs((i % 4) - 1.5) / 3)) for i in range(45)]
    d.line(pts, fill=TOM, width=9, joint="curve")
d.polygon([(140, 170), (230, 120), (330, 140), (400, 105), (385, 160), (400, 215), (325, 185), (230, 205)], fill=TOM)   # peixe
d.ellipse((186, 150, 200, 164), fill=(225, 190, 130, 255))
linha(d, (256, 285), "MARINE SPORTS", BOLD, 62, 400, fill=TOM)
im.save(os.path.join(OUT, "medalhao_marine.png"))
for f in ("plaqueta_ca200.png", "plaqueta_marine.png"):
    q = os.path.join(OUT, f)
    if os.path.exists(q):
        os.remove(q)
print("texturas em", OUT, sorted(os.listdir(OUT)))
