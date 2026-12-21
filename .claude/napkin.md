# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-12-21] O modelo é gerado por script, não editado à mão**
   Do instead: mude `blender/carretilha_caster400.py` (tabela `MM` no topo), rode o script, depois `exportar_glb.py` (mostra o tamanho em mm e as arestas abertas) e `render_vistas.py`.
2. **[2026-12-21] Construído em mm, com objeto raiz de escala 0,001**
   Do instead: escreva coordenadas em mm; câmeras e luzes do render ficam em metros (a carretilha tem cerca de 0,12 m).
3. **[2026-12-21] Luz do Cycles estoura fácil nessa escala**
   Do instead: use luzes de área de 3 a 7 W a cerca de 0,4 m e mundo com força 0,35.

## Domain Behavior Guardrails
1. **[2026-12-21] A fonte do vídeo são as descrições das peças da página antiga (PECAS.md / part() em artifact/index.html)**
   Do instead: forma, cor e posição de cada peça seguem essas descrições (tampas azuis, carretel dourado); 1 unidade da página = 10 mm.
2. **[2026-12-21] A página usa as peças do Blender pelo nome do passo**
   Do instead: o objeto no Blender precisa ter o nome exato do passo; depois de mudar o modelo, rode exportar_glb.py e glb_para_json.py.
3. **[2026-12-21] Contorno 2D que cruza a si mesmo quebra o preenchimento das curvas no Blender**
   Do instead: gere contornos sem cruzamento (como o braço da manivela, feito por amostragem).
2. **[2026-12-21] Boolean depois do Bevel avisa "modifier not first"**
   Do instead: faça `bool_cut` antes de `finish(..., bevel=...)`.
3. **[2026-12-21] O lathe gera uma aresta solta no eixo**
   Do instead: mantenha a remoção de arestas sem faces em `lathe()`.

## Shell & Command Reliability
1. **[2026-12-21] O artefato não serve .glb nem CDN externo garantido; fetch de data: é bloqueado**
   Do instead: mande o modelo como carretilha.json, monte o GLB na memória e leve o three.js em artifact/lib/.
1. **[2026-12-21] YouTube bloqueado no ambiente**
   Do instead: não tente yt-dlp; peça prints do vídeo ou medidas ao usuário.

## User Directives
1. **[2026-12-21] Ser fiel ao vídeo (youtu.be/Ejav1F5xTLA), inclusive nos tamanhos**
   Do instead: use os nomes e a ordem do PECAS.md e mostre renders a cada etapa.
2. **[2026-12-21] Não mexer no projeto Three.js sem pedir**
   Do instead: o trabalho no Blender fica nesta branch; a versão Three.js fica em `claude/nifty-davinci-c1cdyn`.
