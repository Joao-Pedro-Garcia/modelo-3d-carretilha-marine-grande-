"""Gera as texturas das inscricoes vistas no video (rode com o python do sistema, que tem Pillow).

    python3 blender/texturas.py
Fundo transparente: a cor da peca aparece por baixo das letras.
"""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "texturas")
os.makedirs(OUT, exist_ok=True)
F = "/usr/share/fonts/truetype/freefont/"
BOLD = F + "FreeSansBold.ttf"
SCRIPT = F + "FreeSansBoldOblique.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def save(img, name):
    img.save(os.path.join(OUT, name))


# tampa esquerda: "Caster" e "HIGH ENDURANCE REEL" (video, 0:20 e 3:23)
im = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
d.text((512, 330), "Caster", font=font(SCRIPT, 190), fill="#f4f6fa", anchor="ms")
d.line((280, 362, 750, 362), fill="#f4f6fa", width=9)
d.text((512, 730), "HIGH ENDURANCE REEL", font=font(BOLD, 56), fill="#f4f6fa", anchor="ms")
save(im, "etiqueta_esquerda.png")

# tampa direita (video, 5:48, 8:58, 12:56): logotipo Marine Sports, "5.3:1 GEAR RATIO" e "3 BEARING SYSTEM"
im = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
d.text((512, 175), "Marine Sports", font=font(SCRIPT, 92), fill="#f4f6fa", anchor="ms")
d.text((512, 262), "5.3:1", font=font(BOLD, 100), fill="#f4f6fa", anchor="ms")
d.text((512, 310), "GEAR RATIO", font=font(BOLD, 46), fill="#f4f6fa", anchor="ms")
d.text((512, 800), "3 BEARING SYSTEM", font=font(BOLD, 58), fill="#f4f6fa", anchor="ms")
save(im, "etiqueta_direita.png")

# plaqueta dourada oval da capa da porca: "MARINE SPORTS" (video, 0:40)
im = Image.new("RGBA", (512, 384), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
d.ellipse((8, 8, 504, 376), fill="#d9b04a", outline="#8a6a1c", width=10)
d.text((256, 180), "MARINE", font=font(BOLD, 86), fill="#2a1d05", anchor="ms")
d.text((256, 270), "SPORTS", font=font(BOLD, 86), fill="#2a1d05", anchor="ms")
save(im, "plaqueta_marine.png")

# apoio de polegar preto estriado com "CA200" e o logotipo "marine" em prata (video, 8:12)
im = Image.new("RGBA", (512, 240), (14, 14, 16, 255))
d = ImageDraw.Draw(im)
for y in range(0, 240, 16):
    d.rectangle((0, y, 512, y + 5), fill=(24, 24, 27, 255))
d.text((256, 105), "marine", font=font(SCRIPT, 70), fill="#c9ccd2", anchor="ms")
d.text((256, 200), "CA200", font=font(BOLD, 96), fill="#e6e8ec", anchor="ms")
save(im, "plaqueta_ca200.png")
print("texturas em", OUT)
