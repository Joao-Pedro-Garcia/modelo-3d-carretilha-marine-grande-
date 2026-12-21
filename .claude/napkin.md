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
1. **[2026-12-21] Medidas ainda estimadas (classe 6500)**
   Do instead: quando o usuário der uma medida real, troque em `MM` e em MEDIDAS.md e tire o "estimado" dela.
2. **[2026-12-21] Boolean depois do Bevel avisa "modifier not first"**
   Do instead: faça `bool_cut` antes de `finish(..., bevel=...)`.
3. **[2026-12-21] O lathe gera uma aresta solta no eixo**
   Do instead: mantenha a remoção de arestas sem faces em `lathe()`.

## Shell & Command Reliability
1. **[2026-12-21] YouTube bloqueado no ambiente**
   Do instead: não tente yt-dlp; peça prints do vídeo ou medidas ao usuário.

## User Directives
1. **[2026-12-21] Ser fiel ao vídeo (youtu.be/Ejav1F5xTLA), inclusive nos tamanhos**
   Do instead: use os nomes e a ordem do PECAS.md e mostre renders a cada etapa.
2. **[2026-12-21] Não mexer no projeto Three.js sem pedir**
   Do instead: o trabalho no Blender fica nesta branch; a versão Three.js fica em `claude/nifty-davinci-c1cdyn`.
