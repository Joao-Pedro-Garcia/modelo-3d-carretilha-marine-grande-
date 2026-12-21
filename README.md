# Modelo 3D da carretilha Marine Sports Caster 400 3BI (Blender)

Refeito no Blender 5.3, peça por peça, com tamanho real em milímetros. As medidas são **estimadas**
(veja [MEDIDAS.md](MEDIDAS.md)). A ordem e os nomes das peças seguem o vídeo
[Montando uma Carretilha Marine Sports Caster 400-3bi](https://youtu.be/Ejav1F5xTLA) ([PECAS.md](PECAS.md)).

![Vistas](renders/folha_de_vistas.png)

## Arquivos
- `blender/carretilha_caster400.blend`: cena do Blender. São 77 peças, cada uma com o nome do PECAS.md, em
  4 coleções: Armação, Carretel, Lado direito (manivela) e Ponte esquerda.
- `export/carretilha_caster400.glb`: o mesmo modelo para a web (1,2 MB, 47 mil triângulos, em metros).
- `renders/`: vistas de conferência e a vista explodida.

## Como refazer
```bash
blender -b --factory-startup -P blender/carretilha_caster400.py -- --out blender/carretilha_caster400.blend
blender -b blender/carretilha_caster400.blend -P blender/exportar_glb.py -- export/carretilha_caster400.glb
blender -b blender/carretilha_caster400.blend -P blender/render_vistas.py -- --out renders
blender -b blender/carretilha_caster400.blend -P blender/render_vistas.py -- --out renders --explodir 1
```

A versão anterior, em Three.js com montagem interativa, continua na branch `claude/nifty-davinci-c1cdyn`.
