# Modelo 3D da carretilha Marine Sports Caster 400 3BI (Blender)

Feito no Blender 5.3, peça por peça, a partir da foto da CA400 e de quadros reais do vídeo
[youtu.be/vEg7QTxI6fk](https://youtu.be/vEg7QTxI6fk). O que foi medido e o que é aproximado está em
[MEDIDAS.md](MEDIDAS.md). A ordem e os nomes das peças seguem o vídeo
[Montando uma Carretilha Marine Sports Caster 400-3bi](https://youtu.be/Ejav1F5xTLA) ([PECAS.md](PECAS.md)).

![Vistas](renders/folha_de_vistas.png)

## Página interativa (`artifact/`)
- **Explorar:** girar, vistas prontas (3/4, Frente, Manivela, Esquerda, Cima), vista explodida, esconder tampas,
  girar sozinho, lista das peças e medidas.
- **Professor:** as peças ficam numa bancada e você monta na ordem do vídeo. Uma seta amarela marca a peça certa,
  uma cópia azul mostra onde ela encaixa, cada passo tem as ferramentas e o link para o momento do vídeo. Peça fora
  de ordem é recusada. Botões: Fazer este passo, Voltar um passo, Recomeçar.

## Arquivos
- `blender/carretilha_caster400.blend`: cena do Blender. São 75 peças, cada uma com o nome do PECAS.md, em
  4 coleções: Armação, Carretel, Lado direito (manivela) e Ponte esquerda.
- `export/carretilha_caster400.glb`: o mesmo modelo para a web (3,3 MB, 121 mil triângulos, em metros).
- `renders/`: vistas de conferência e a vista explodida.

## Como refazer
```bash
python3 blender/texturas.py
blender -b --factory-startup -P blender/carretilha_caster400.py -- --out blender/carretilha_caster400.blend
blender -b blender/carretilha_caster400.blend -P blender/exportar_glb.py -- export/carretilha_caster400.glb
python3 blender/glb_para_json.py export/carretilha_caster400.glb artifact/carretilha.json
blender -b blender/carretilha_caster400.blend -P blender/comparar_foto.py -- saida.png          # pela câmera da foto
blender -b blender/carretilha_caster400.blend -P blender/explodida.py -- saida.png explodida     # ou direita, esquerda
```
