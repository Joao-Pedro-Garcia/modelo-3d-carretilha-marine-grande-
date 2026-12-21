# Modelo 3D da carretilha Marine Sports Caster 400 3BI (Blender)

Modelada no Blender 5.3, peça por peça, na ordem e com a aparência do vídeo
[Montando uma Carretilha Marine Sports Caster 400-3bi](https://youtu.be/Ejav1F5xTLA), em milímetros
(medidas aproximadas: [MEDIDAS.md](MEDIDAS.md)). Peças e ferramentas de cada passo: [PECAS.md](PECAS.md).

![Vistas](renders/folha_de_vistas.png)

## Página interativa (`artifact/`)
A página carrega as peças do Blender e tem:
- **Professor:** guia a montagem na ordem do vídeo, com seta amarela, cópia azul do encaixe, explicação e link
  para o momento do vídeo. Peças fora de ordem são recusadas.
- **Mover livremente:** arraste peças e ferramentas como quiser; parafusos só apertam com a ferramenta certa.
- **Problema da minha carretilha:** descreva o defeito, o Claude escolhe o mais provável e a página guia o conserto.
- Animação de montar e desmontar, vista explodida, câmeras prontas e tela cheia.

## Arquivos
- `blender/carretilha_caster400.py`: gera o `.blend` (63 peças com o nome de cada passo + a armação).
- `blender/texturas.py`: gera as etiquetas (`blender/texturas/`).
- `export/carretilha_caster400.glb`: o modelo para a web, em metros.
- `artifact/`: a página; `carretilha.json` é o mesmo GLB em formato de texto.

## Como refazer
```bash
python3 blender/texturas.py
blender -b --factory-startup -P blender/carretilha_caster400.py -- --out blender/carretilha_caster400.blend
blender -b blender/carretilha_caster400.blend -P blender/exportar_glb.py -- export/carretilha_caster400.glb
python3 blender/glb_para_json.py export/carretilha_caster400.glb artifact/carretilha.json
blender -b blender/carretilha_caster400.blend -P blender/render_vistas.py -- --out renders
```
