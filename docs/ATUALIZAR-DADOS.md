# Como atualizar o simulador com informações confirmadas

## Corrigir/confirmar uma peça
Em `src/data/components/parts.ts`:
- `confidence`: 1 (confirmado em foto/documento), 2 (provável), 3 (provisório).
- `evidence`: descreva a fonte (ex.: "Foto D06-02 do registro").
- `home.position` / `home.rotation`: pose montada (graus, eixo do carretel = X).
- `removalDir`, `removalDist`, `unscrewTurns`: como a peça sai.
- `symmetryAxis` / `flipSymmetric`: simetria usada na validação do encaixe.

## Corrigir a sequência
Em `src/data/disassembly-sequence/steps.ts` edite `parts`, `blockedBy`, `instructions`, `confidence` e
remova `virtual: true` quando a etapa for confirmada na peça real. A montagem é recalculada sozinha.
Abra *Menu ⋮ → Sobre* para ver a verificação automática das dependências.

## Adicionar uma peça nova
1. Adicione a entrada em `parts.ts` (id único, `num`, grupo, etc.).
2. Crie a geometria (ou use `modelUrl` com GLB) e registre a chave em `models/reel/PartModel.tsx`
   e no tipo `GeometryKey` (`src/types/index.ts`).
3. Inclua-a em uma etapa de `steps.ts` (ou marque `structural: true`).

## Modelos GLB
Veja `public/models/README.md`.
