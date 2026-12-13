# Arquitetura

Stack: **React 18 + TypeScript + Vite**, **Three.js** via **React Three Fiber** + **Drei**, estado com **Zustand**
(persistido em `localStorage`), fotos em **IndexedDB**. CSS puro (tema escuro).

```
src/
  types/                      Tipos centrais (PartDef, PartState, DisassemblyStep, PhotoMeta…)
  data/
    components/parts.ts       CATÁLOGO de peças: nome, grupo, confiança + evidência, função, localização,
                              relacionadas, pose montada, vetor da vista explodida, direção de retirada,
                              simetria (para validar encaixe), modelUrl opcional (GLB)
    components/groups.ts      Grupos A–F
    components/geometry-constants.ts  Eixos e raios ilustrativos
    disassembly-sequence/steps.ts     Etapas de desmontagem + dependências (blockedBy) + flag virtual
    assembly-sequence/derive.ts       Montagem DERIVADA (inversão) + pré-requisitos + validação automática
    references/photos.ts      Metadados das 6 fotos reais de referência
  models/
    reel/geo.ts               Geradores procedurais (engrenagem, serrilhado, torneado, extrusão, hélice)
    reel/materials.tsx        Conjunto de materiais POR PEÇA (destaque, transparência, cor por confiança, fantasma)
    reel/PartModel.tsx        Despacho geometria procedural ↔ GLB real
    external/ internal/ gears/ bearings/ screws/   Geometria de cada peça
  store/useReelStore.ts       Estado global: poses, instalada/oculta, conservação, etapas, animação,
                              desfazer/refazer (snapshots), histórico, persistência
  services/                   photoDb (IndexedDB), photoStore, projectIO (exportar/importar)
  components/
    viewer3d/                 Canvas, PartObject (peça independente), fantasmas, gizmo, câmera, corte
    controls/                 Barra de visualização, ajuste fino (NudgePad)
    component-list/           Lista por grupos + pesquisa + filtros
    interface/                Barra superior, painel da peça, painel de exploração, comuns
    disassembly/ assembly/    Painéis de etapas
    workbench/                Bancada + visualizador 3D isolado
    photo-record/             Registro fotográfico + comparação foto × 3D
  hooks/useShortcuts.ts       Atalhos de teclado
```

## Modelo de dados

- **Pose armazenada** (`PartState.position/quaternion`) = pose real da peça, sem a vista explodida.
- **Pose exibida** (`displayedPose`) = pose armazenada + animação ativa + `explode × vetor` (somente peças instaladas).
- Cada peça é um `<group name="part:ID">` independente; a cada quadro (`useFrame`) recebe a pose exibida,
  exceto enquanto o gizmo a arrasta. Ao soltar, a pose é gravada no estado (com entrada de histórico).

## Dependências mecânicas

`DisassemblyStep.blockedBy` lista peças que precisam estar FORA antes da etapa.
Na montagem (derivada):
- **pré-requisitos** de X = peças cujo `blockedBy` contém X (precisam estar instaladas antes);
- **obstruções** de X = `blockedBy` da etapa de X (precisam estar fora).
`validateSequences()` verifica ao iniciar que cada dependência é retirada antes e que toda peça removível
pertence a uma etapa (resultado em *Menu ⋮ → Sobre*).

## Encaixe (montagem)

`alignment()` compara pose atual × original: distância e ângulo; peças com `symmetryAxis` ignoram o giro em
torno do próprio eixo; `flipSymmetric` aceita os dois sentidos; caso contrário uma inversão (> 150°) é
reportada. Limites: 0,3 unidade e 15°. Só então "Confirmar instalação" anima até a pose exata.

## Desempenho (Android)

DPR limitado a 1,75; sem sombras dinâmicas; iluminação por Lightformers locais (sem HDRI externo); geometrias
memorizadas e compartilhadas; a cena principal pausa (`frameloop="never"`) na Bancada e no Registro.
