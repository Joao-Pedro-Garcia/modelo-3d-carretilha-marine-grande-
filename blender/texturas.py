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
d.text((512, 400), "Caster", font=font(SCRIPT, 200), fill="#f4f6fa", anchor="ms")
d.line((270, 432, 760, 432), fill="#f4f6fa", width=9)
d.text((512, 700), "HIGH ENDURANCE REEL", font=font(BOLD, 56), fill="#f4f6fa", anchor="ms")
save(im, "etiqueta_esquerda.png")

# tampa direita: relacao de recolhimento "5.3:1" (video, 0:45), na parte de cima da tampa
im = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
d.text((512, 300), "5.3:1", font=font(BOLD, 150), fill="#f4f6fa", anchor="ms")
d.text((512, 370), "GEAR RATIO", font=font(BOLD, 60), fill="#f4f6fa", anchor="ms")
d.text((512, 790), "CA200 3BB", font=font(BOLD, 84), fill="#f4f6fa", anchor="ms")   # video, 2:36
save(im, "etiqueta_direita.png")

# plaqueta dourada oval da capa da porca: "MARINE SPORTS" (video, 0:40)
im = Image.new("RGBA", (512, 384), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
d.ellipse((8, 8, 504, 376), fill="#d9b04a", outline="#8a6a1c", width=10)
d.text((256, 180), "MARINE", font=font(BOLD, 86), fill="#2a1d05", anchor="ms")
d.text((256, 270), "SPORTS", font=font(BOLD, 86), fill="#2a1d05", anchor="ms")
save(im, "plaqueta_marine.png")

# plaqueta preta do apoio de polegar: "CA200" (video, 0:05)
im = Image.new("RGBA", (512, 160), (14, 14, 16, 255))
d = ImageDraw.Draw(im)
d.text((256, 112), "CA200", font=font(BOLD, 110), fill="#f4f6fa", anchor="ms")
save(im, "plaqueta_ca200.png")
print("texturas em", OUT)
