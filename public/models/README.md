# Modelos GLB reais

Coloque aqui arquivos `.glb` de peças (ex.: escaneadas ou modeladas a partir da peça real).

1. A origem do GLB deve coincidir com a **pose montada** da peça (mesma origem usada em `home.position`
   em `src/data/components/parts.ts`), eixo do carretel = X, para cima = Y, frente (guia de linha) = Z.
2. Em `parts.ts`, adicione `modelUrl: 'models/nome-da-peca.glb'` à peça.
3. A geometria procedural continua como fallback enquanto o GLB carrega.
