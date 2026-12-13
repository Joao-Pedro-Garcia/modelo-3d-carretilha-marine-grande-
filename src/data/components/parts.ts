import type { PartDef } from '../../types';
import { H_AXIS as H, LW_AXIS as LW } from './geometry-constants';

const X: [number, number, number] = [1, 0, 0];
const NX: [number, number, number] = [-1, 0, 0];

/** Posição em um raio/ângulo na face lateral (ângulo medido de +Z para +Y, em graus). */
function onFace(x: number, r: number, deg: number): [number, number, number] {
  const a = (deg * Math.PI) / 180;
  return [x, +(r * Math.sin(a)).toFixed(3), +(r * Math.cos(a)).toFixed(3)];
}
function radial(deg: number, k: number): [number, number, number] {
  const a = (deg * Math.PI) / 180;
  return [0, +(k * Math.sin(a)).toFixed(3), +(k * Math.cos(a)).toFixed(3)];
}

const handleScrewAngles = [100, 220, 340];
const oppScrewAngles = [45, 135, 225, 315];

const P = (p: PartDef) => p;

export const PARTS: PartDef[] = [
  // ───────────── GRUPO A — ESTRUTURA EXTERNA ─────────────
  P({
    id: 'frame', num: 1, name: 'Estrutura metálica (anéis laterais)', group: 'A', confidence: 1, structural: true,
    evidence: 'Anéis prateados entre as tampas azuis e o carretel visíveis nas fotos 1, 2, 5. A ponte inferior que liga os anéis é ilustrativa (nível 3).',
    function: 'Estrutura que une os dois lados e sustenta barras, pé e tampas.',
    location: 'Entre as duas tampas laterais, envolvendo o carretel.',
    related: ['sidePlateHandle', 'oppositeCap', 'pillarTop', 'pillarBottom', 'pillarRear', 'foot'],
    geometry: 'frame', home: { position: [0, 0, 0], rotation: [0, 0, 0] },
    explode: [0, 0, 0], removalDir: [0, -1, 0], shell: true, refPhotos: ['ref01', 'ref02'],
  }),
  P({
    id: 'sidePlateHandle', num: 2, name: 'Tampa lateral — lado da manivela', group: 'A', confidence: 1,
    evidence: 'Fotos 2, 3, 4, 5: tampa azul anodizada com "5.3:1 GEAR" e "BEARING". Forma interna é ilustrativa.',
    function: 'Fecha o lado da transmissão; aloja engrenagens e mancais do eixo da manivela e do carretel.',
    location: 'Lado direito (lado da manivela), presa por 3 parafusos.',
    related: ['screwH1', 'screwH2', 'screwH3', 'handle', 'starDrag', 'castControl', 'mainGear', 'pinion', 'bearingH'],
    geometry: 'sidePlateHandle', home: { position: [0, 0, 0], rotation: [0, 0, 0] },
    explode: [2.2, 0, 0], removalDir: X, removalDist: 3.5, shell: true, refPhotos: ['ref03', 'ref02', 'ref05'],
  }),
  ...handleScrewAngles.map((ang, i) => P({
    id: `screwH${i + 1}`, num: 3 + i, name: `Parafuso da tampa (lado manivela) ${i + 1}`, group: 'A', confidence: 1,
    evidence: 'Fotos 2 e 3: parafusos de cabeça serrilhada com fenda na tampa do lado da manivela (3 unidades na foto 3). Comprimento da rosca ilustrativo.',
    function: 'Fixa a tampa do lado da manivela à estrutura.',
    location: `Face externa da tampa do lado da manivela, borda (posição ${i + 1} de 3).`,
    related: ['sidePlateHandle', 'frame'],
    geometry: 'thumbScrew', home: { position: onFace(3.45, 2.55, ang), rotation: [0, 0, 0] },
    explode: [3.2, ...radial(ang, 0.5).slice(1)] as [number, number, number], removalDir: X, removalDist: 0.9, unscrewTurns: 4,
    symmetryAxis: X, refPhotos: ['ref03', 'ref02'],
  })),
  P({
    id: 'oppositeCap', num: 6, name: 'Tampa lateral oposta ("caster HIGH ENDURANCE REEL")', group: 'A', confidence: 1,
    evidence: 'Foto 6: tampa azul com logotipo e 4 parafusos Phillips. Se ela sai inteira ou só a capa central NÃO está confirmado.',
    function: 'Fecha o lado oposto à manivela; provável alojamento de mancal e do sistema de freio de lançamento.',
    location: 'Lado esquerdo (oposto à manivela).',
    related: ['screwO1', 'screwO2', 'screwO3', 'screwO4', 'sideSelector', 'centrifugalBrake', 'bearingO'],
    geometry: 'oppositeCap', home: { position: [0, 0, 0], rotation: [0, 0, 0] },
    explode: [-2.2, 0, 0], removalDir: NX, removalDist: 3.5, shell: true, refPhotos: ['ref06'],
  }),
  ...oppScrewAngles.map((ang, i) => P({
    id: `screwO${i + 1}`, num: 7 + i, name: `Parafuso Phillips (tampa oposta) ${i + 1}`, group: 'A', confidence: 1,
    evidence: 'Foto 6: 4 parafusos Phillips na tampa oposta. Comprimento ilustrativo.',
    function: 'Fixa a tampa oposta.',
    location: `Face externa da tampa oposta (posição ${i + 1} de 4).`,
    related: ['oppositeCap'],
    geometry: 'phillipsScrew', home: { position: onFace(-3.45, 2.45, ang), rotation: [0, 0, 0] },
    explode: [-3.0, ...radial(ang, 0.5).slice(1)] as [number, number, number], removalDir: NX, removalDist: 0.8, unscrewTurns: 4,
    symmetryAxis: X, refPhotos: ['ref06'],
  })),
  P({
    id: 'foot', num: 11, name: 'Pé de fixação na vara', group: 'A', confidence: 1, structural: true,
    evidence: 'Fotos 1, 2, 5: pé metálico prateado sob a carretilha. Comprimento e fixação ilustrativos.',
    function: 'Fixa a carretilha no porta-molinete da vara.',
    location: 'Parte inferior da estrutura.',
    related: ['frame'],
    geometry: 'foot', home: { position: [0, -3.0, 0.1], rotation: [0, 0, 0] },
    explode: [0, -1.6, 0], removalDir: [0, -1, 0], refPhotos: ['ref02', 'ref01'],
  }),
  P({
    id: 'thumbBar', num: 12, name: 'Barra de polegar "CA400 3BI"', group: 'A', confidence: 1, structural: true,
    evidence: 'Fotos 1, 4, 5: barra preta com "CA400 3BI". Função de liberação do carretel (embreagem) é PROVÁVEL (nível 2), não confirmada.',
    function: 'Provável acionamento da embreagem (liberação do carretel para o arremesso).',
    location: 'Topo, entre os anéis da estrutura, atrás do carretel.',
    related: ['frame', 'pinion', 'spool'],
    geometry: 'thumbBar', home: { position: [0, 0, 0], rotation: [0, 0, 0] },
    explode: [0, 1.5, -0.3], removalDir: [0, 1, 0], shell: true, refPhotos: ['ref04', 'ref05'],
  }),
  P({
    id: 'pillarTop', num: 13, name: 'Barra de sustentação superior-frontal', group: 'A', confidence: 1, structural: true,
    evidence: 'Foto 1: barras cromadas próximas à barra de polegar. Posição exata aproximada.',
    function: 'Barra de ligação entre os lados da estrutura.',
    location: 'Frente, parte superior.',
    related: ['frame'], geometry: 'pillarTop',
    home: { position: [0, 1.9, 2.05], rotation: [0, 0, 0] },
    explode: [0, 0.9, 1.0], removalDir: [0, 0, 1], symmetryAxis: X, flipSymmetric: true, refPhotos: ['ref01'],
  }),
  P({
    id: 'pillarBottom', num: 14, name: 'Barra de sustentação inferior-frontal', group: 'A', confidence: 1, structural: true,
    evidence: 'Fotos 2 e 5: barra cromada abaixo da guia de linha. Posição exata aproximada.',
    function: 'Barra de ligação entre os lados da estrutura.',
    location: 'Frente, parte inferior, abaixo do tubo da guia.',
    related: ['frame', 'wormTube'], geometry: 'pillarBottom',
    home: { position: [0, -2.3, 1.6], rotation: [0, 0, 0] },
    explode: [0, -1.0, 1.0], removalDir: [0, 0, 1], symmetryAxis: X, flipSymmetric: true, refPhotos: ['ref02', 'ref05'],
  }),
  P({
    id: 'pillarRear', num: 15, name: 'Barra de sustentação traseira', group: 'A', confidence: 2, structural: true,
    evidence: 'Foto 1 sugere uma barra no lado do pé. Posição traseira é provável, não confirmada.',
    function: 'Barra de ligação entre os lados da estrutura.',
    location: 'Traseira inferior (provável).',
    related: ['frame'], geometry: 'pillarRear',
    home: { position: [0, -1.4, -2.45], rotation: [0, 0, 0] },
    explode: [0, -0.6, -1.0], removalDir: [0, 0, -1], symmetryAxis: X, flipSymmetric: true, refPhotos: ['ref01'],
  }),
  P({
    id: 'clickerButton', num: 16, name: 'Botão preto estriado (tampa lado manivela)', group: 'A', confidence: 1,
    evidence: 'Fotos 2, 4 e 5: botão preto estriado na borda da tampa do lado da manivela. FUNÇÃO NÃO CONFIRMADA (provável catraca sonora).',
    function: 'Função a confirmar (em mecanismos equivalentes: liga/desliga catraca sonora).',
    location: 'Borda superior-traseira da tampa do lado da manivela.',
    related: ['sidePlateHandle'],
    geometry: 'clickerButton', home: { position: onFace(2.95, 3.0, 110), rotation: [-20, 0, 0] },
    explode: [2.2, 0.6, -0.2], removalDir: X, removalDist: 3.5, refPhotos: ['ref04', 'ref02'],
  }),
  P({
    id: 'sideSelector', num: 17, name: 'Seletor preto curvo (tampa oposta)', group: 'A', confidence: 1,
    evidence: 'Foto 6: seletor preto curvo na borda da tampa oposta. FUNÇÃO NÃO CONFIRMADA (provável ajuste do freio de lançamento).',
    function: 'Função a confirmar.',
    location: 'Borda da face externa da tampa oposta.',
    related: ['oppositeCap', 'centrifugalBrake'],
    geometry: 'sideSelector', home: { position: [-3.47, 0, 0], rotation: [0, 0, 0] },
    explode: [-2.6, 0, -0.4], removalDir: NX, removalDist: 3.5, refPhotos: ['ref06'],
  }),

  // ───────────── GRUPO B — CARRETEL ─────────────
  P({
    id: 'spool', num: 20, name: 'Carretel de alumínio (com linha)', group: 'B', confidence: 1,
    evidence: 'Fotos 1, 2, 4, 5: carretel com flanges douradas e linha cinza. Diâmetros ilustrativos.',
    function: 'Armazena a linha; gira no arremesso e no recolhimento.',
    location: 'Centro da carretilha, entre os anéis da estrutura.',
    related: ['spoolShaft', 'pinion', 'bearingH', 'bearingO', 'centrifugalBrake'],
    geometry: 'spool', home: { position: [0, 0, 0], rotation: [0, 0, 0] },
    explode: [0, 0, 0], removalDir: X, removalDist: 6.5, symmetryAxis: X, refPhotos: ['ref01', 'ref02'],
  }),
  P({
    id: 'spoolShaft', num: 21, name: 'Eixo do carretel', group: 'B', confidence: 2,
    evidence: 'Não visível. Presente em mecanismos equivalentes (carretilha de perfil redondo).',
    function: 'Eixo de rotação do carretel, apoiado nos rolamentos laterais.',
    location: 'Atravessa o centro do carretel.',
    related: ['spool', 'bearingH', 'bearingO', 'pinion'],
    geometry: 'spoolShaft', home: { position: [0, 0, 0], rotation: [0, 0, 0] },
    explode: [0.4, 0, 0], removalDir: X, removalDist: 6.5, symmetryAxis: X,
  }),

  // ───────────── GRUPO C — MANIVELA E TRANSMISSÃO ─────────────
  P({
    id: 'handle', num: 30, name: 'Manivela dupla (braço)', group: 'C', confidence: 1,
    evidence: 'Fotos 2, 3, 5: braço azul com furos de alívio e emblema dourado.',
    function: 'Transmite o giro do usuário ao eixo da manivela.',
    location: 'Externa, lado da manivela, sobre a estrela.',
    related: ['handleKnob1', 'handleKnob2', 'handleNut', 'starDrag', 'handleShaft'],
    geometry: 'handle', home: { position: [4.25, H.y, H.z], rotation: [0, 0, 0] },
    explode: [4.2, 0, 0], removalDir: X, removalDist: 2.0, refPhotos: ['ref03', 'ref05'],
  }),
  ...[1, -1].map((s, i) => P({
    id: `handleKnob${i + 1}`, num: 31 + i, name: `Manopla ${i + 1}`, group: 'C', confidence: 1,
    evidence: 'Fotos 2, 3, 5: manoplas pretas achatadas. Fixação na manivela não confirmada (retiradas junto com o braço).',
    function: 'Empunhadura do usuário.',
    location: `Extremidade ${s > 0 ? 'superior' : 'inferior'} do braço da manivela.`,
    related: ['handle'],
    geometry: 'handleKnob', home: { position: [4.75, +(H.y + 2.5 * s).toFixed(3), H.z], rotation: [0, 0, 0] },
    explode: [4.2, 0.5 * s, 0], removalDir: X, removalDist: 2.0, refPhotos: ['ref05'],
  })),
  P({
    id: 'handleNut', num: 33, name: 'Porca de fixação da manivela', group: 'C', confidence: 2,
    evidence: 'NÃO visível nas fotos. Fixação por porca é padrão em mecanismos equivalentes; pode existir placa/trava sobre ela.',
    function: 'Prende o braço da manivela ao eixo.',
    location: 'Centro do braço da manivela, no eixo.',
    related: ['handle', 'handleShaft'],
    geometry: 'handleNut', home: { position: [4.47, H.y, H.z], rotation: [0, 0, 0] },
    explode: [5.0, 0, 0], removalDir: X, removalDist: 1.2, unscrewTurns: 4, symmetryAxis: X,
  }),
  P({
    id: 'handleShaft', num: 34, name: 'Eixo da manivela', group: 'C', confidence: 2,
    evidence: 'Não visível. Presente em mecanismos equivalentes.',
    function: 'Liga a manivela à engrenagem principal.',
    location: 'Atravessa a tampa do lado da manivela, deslocado do eixo do carretel.',
    related: ['handle', 'mainGear', 'starDrag', 'dragWashers', 'antiReverse'],
    geometry: 'handleShaft', home: { position: [3.6, H.y, H.z], rotation: [0, 0, 0] },
    explode: [1.3, 0, 0], removalDir: X, removalDist: 3.0, symmetryAxis: X,
  }),
  P({
    id: 'mainGear', num: 35, name: 'Engrenagem principal (coroa)', group: 'C', confidence: 2,
    evidence: 'Relação 5,3:1 CONFIRMADA (foto 3). Engrenagem não vista; número de dentes ilustrativo (53/10).',
    function: 'Multiplica a rotação da manivela para o pinhão (5,3 voltas do carretel por volta).',
    location: 'Dentro da tampa do lado da manivela, no eixo da manivela.',
    related: ['pinion', 'handleShaft', 'dragWashers', 'antiReverse'],
    geometry: 'mainGear', home: { position: [2.95, H.y, H.z], rotation: [0, 0, 0] },
    explode: [1.0, 0, 0], removalDir: X, removalDist: 3.0, symmetryAxis: X,
  }),
  P({
    id: 'pinion', num: 36, name: 'Pinhão', group: 'C', confidence: 2,
    evidence: 'Não visível. Pinhão engrenado à coroa no eixo do carretel é padrão em mecanismos equivalentes.',
    function: 'Recebe o movimento da coroa e gira o carretel; desacopla na embreagem.',
    location: 'Dentro da tampa do lado da manivela, no eixo do carretel.',
    related: ['mainGear', 'spoolShaft', 'thumbBar'],
    geometry: 'pinion', home: { position: [2.95, 0, 0], rotation: [0, 0, 0] },
    explode: [0.9, 0, 0], removalDir: X, removalDist: 3.0, symmetryAxis: X,
  }),
  P({
    id: 'wormGear', num: 37, name: 'Engrenagem do sem-fim', group: 'C', confidence: 3,
    evidence: 'REPRESENTAÇÃO PROVISÓRIA. A cadeia de acionamento da guia de linha não foi observada.',
    function: 'Aciona o eixo sem-fim da guia de linha a partir da transmissão.',
    location: 'Provável: lado da manivela, na ponta do eixo sem-fim.',
    related: ['worm', 'mainGear'],
    geometry: 'wormGear', home: { position: [2.85, LW.y, LW.z], rotation: [0, 0, 0] },
    explode: [1.3, -0.3, 0.4], removalDir: X, removalDist: 3.0, symmetryAxis: X,
  }),

  // ───────────── GRUPO D — FREIO E REGULAGEM ─────────────
  P({
    id: 'starDrag', num: 40, name: 'Estrela de fricção (drag)', group: 'D', confidence: 1,
    evidence: 'Fotos 2, 4, 5: estrela azul entre o braço da manivela e a tampa.',
    function: 'Ajusta a pressão sobre os discos de fricção (freio de recolhimento).',
    location: 'Eixo da manivela, entre o braço e a tampa.',
    related: ['handle', 'dragWashers', 'mainGear', 'handleShaft'],
    geometry: 'starDrag', home: { position: [3.95, H.y, H.z], rotation: [0, 0, 0] },
    explode: [3.3, 0, 0], removalDir: X, removalDist: 1.5, unscrewTurns: 3, symmetryAxis: X, refPhotos: ['ref05', 'ref04'],
  }),
  P({
    id: 'castControl', num: 41, name: 'Botão de regulagem do carretel (serrilhado)', group: 'D', confidence: 1,
    evidence: 'Fotos 2, 3, 4: botão serrilhado prateado no eixo do carretel. Função de tensão do carretel é PROVÁVEL.',
    function: 'Provável regulagem de tensão lateral do eixo do carretel (controle de lançamento).',
    location: 'Face externa da tampa do lado da manivela, no eixo do carretel.',
    related: ['castWasher', 'bearingH', 'spoolShaft'],
    geometry: 'castControl', home: { position: [3.7, 0, 0], rotation: [0, 0, 0] },
    explode: [3.8, 0, 0], removalDir: X, removalDist: 1.4, unscrewTurns: 5, symmetryAxis: X, refPhotos: ['ref04', 'ref02'],
  }),
  P({
    id: 'castWasher', num: 42, name: 'Arruela/pastilha de atrito da regulagem', group: 'D', confidence: 2,
    evidence: 'Não visível. Presente em mecanismos equivalentes dentro do botão de regulagem.',
    function: 'Superfície de atrito contra a ponta do eixo do carretel.',
    location: 'Dentro do botão de regulagem.',
    related: ['castControl', 'spoolShaft'],
    geometry: 'castWasher', home: { position: [3.5, 0, 0], rotation: [0, 0, 0] },
    explode: [3.2, 0, 0], removalDir: X, removalDist: 1.6, symmetryAxis: X, flipSymmetric: true,
  }),
  P({
    id: 'dragWashers', num: 43, name: 'Conjunto de discos de fricção', group: 'D', confidence: 2,
    evidence: 'Não visível. Estrela de fricção (confirmada) indica discos de fricção; quantidade e materiais NÃO confirmados.',
    function: 'Geram o atrito controlado do freio de recolhimento.',
    location: 'Eixo da manivela, junto à engrenagem principal.',
    related: ['starDrag', 'mainGear'],
    geometry: 'dragWasher', home: { position: [3.2, H.y, H.z], rotation: [0, 0, 0] },
    explode: [1.6, 0, 0], removalDir: X, removalDist: 3.0, symmetryAxis: X,
  }),
  P({
    id: 'antiReverse', num: 44, name: 'Sistema anti-retorno (trava)', group: 'D', confidence: 3,
    evidence: 'REPRESENTAÇÃO PROVISÓRIA. Tipo (catraca/rolamento unidirecional) e posição não confirmados.',
    function: 'Impede a manivela de girar para trás.',
    location: 'Provável: eixo da manivela, dentro da tampa.',
    related: ['handleShaft', 'mainGear'],
    geometry: 'antiReverse', home: { position: [2.72, H.y, H.z], rotation: [0, 0, 0] },
    explode: [0.5, 0, 0], removalDir: X, removalDist: 3.0, symmetryAxis: X,
  }),
  P({
    id: 'centrifugalBrake', num: 45, name: 'Freio de lançamento (centrífugo)', group: 'D', confidence: 3,
    evidence: 'REPRESENTAÇÃO PROVISÓRIA. Existência, tipo e posição NÃO confirmados na sua unidade.',
    function: 'Limita a velocidade do carretel no arremesso (evita cabeleira).',
    location: 'Provável: sob a tampa oposta, na ponta do eixo do carretel.',
    related: ['spoolShaft', 'oppositeCap', 'sideSelector'],
    geometry: 'centrifugalBrake', home: { position: [-2.85, 0, 0], rotation: [0, 0, 0] },
    explode: [-1.2, 0, 0], removalDir: NX, removalDist: 3.0, symmetryAxis: X,
  }),

  // ───────────── GRUPO E — GUIA DE LINHA ─────────────
  P({
    id: 'wormTube', num: 50, name: 'Tubo da guia de linha', group: 'E', confidence: 1, structural: true,
    evidence: 'Fotos 1 e 5: tubo cromado onde corre o carro da guia.',
    function: 'Aloja o eixo sem-fim e serve de trilho ao carro da guia.',
    location: 'Frente, parte inferior, paralelo ao carretel.',
    related: ['worm', 'carriage', 'pawl'],
    geometry: 'wormTube', home: { position: [0, LW.y, LW.z], rotation: [0, 0, 0] },
    explode: [0, -0.2, 0.6], removalDir: [0, 0, 1], symmetryAxis: X, refPhotos: ['ref01', 'ref05'],
  }),
  P({
    id: 'worm', num: 51, name: 'Eixo sem-fim (cruzado)', group: 'E', confidence: 2,
    evidence: 'Não visível (dentro do tubo). Padrão em guias de linha com carro em tubo.',
    function: 'Desloca o carro da guia de um lado ao outro durante o recolhimento.',
    location: 'Dentro do tubo da guia de linha.',
    related: ['wormTube', 'pawl', 'wormGear'],
    geometry: 'worm', home: { position: [0, LW.y, LW.z], rotation: [0, 0, 0] },
    explode: [0, -0.6, 1.1], removalDir: X, removalDist: 6.5, symmetryAxis: X,
  }),
  P({
    id: 'carriage', num: 52, name: 'Carro da guia de linha', group: 'E', confidence: 1,
    evidence: 'Foto 1: carro cromado em T sobre o tubo. Forma de retirada NÃO confirmada.',
    function: 'Transporta o passador de linha ao longo do carretel.',
    location: 'Sobre o tubo da guia, à frente do carretel.',
    related: ['lineGuideWire', 'pawlCap', 'pawl', 'wormTube'],
    geometry: 'carriage', home: { position: [0, LW.y, LW.z], rotation: [0, 0, 0] },
    explode: [0, 0, 1.6], removalDir: X, removalDist: 5.5, refPhotos: ['ref01', 'ref05'],
  }),
  P({
    id: 'lineGuideWire', num: 53, name: 'Passador de linha (arame em U)', group: 'E', confidence: 1,
    evidence: 'Fotos 1, 4, 5: arame dourado em U duplo sobre o carro.',
    function: 'Conduz a linha para distribuí-la uniformemente no carretel.',
    location: 'Topo do carro da guia, à frente do carretel.',
    related: ['carriage'],
    geometry: 'lineGuideWire', home: { position: [0, LW.y + 0.6, LW.z], rotation: [0, 0, 0] },
    explode: [0, 0.7, 1.9], removalDir: X, removalDist: 5.5, refPhotos: ['ref01'],
  }),
  P({
    id: 'pawlCap', num: 54, name: 'Tampa da lingueta (carro da guia)', group: 'E', confidence: 2,
    evidence: 'Foto 1: cilindro cromado no carro, oposto ao passador. Que seja a tampa rosqueada da lingueta é PROVÁVEL.',
    function: 'Provável: retém a lingueta dentro do carro.',
    location: 'Parte inferior do carro da guia.',
    related: ['pawl', 'carriage'],
    geometry: 'pawlCap', home: { position: [0, LW.y - 0.62, LW.z], rotation: [0, 0, 0] },
    explode: [0, -1.4, 1.6], removalDir: [0, -1, 0], removalDist: 1.2, unscrewTurns: 3, symmetryAxis: [0, 1, 0], refPhotos: ['ref01'],
  }),
  P({
    id: 'pawl', num: 55, name: 'Lingueta da guia', group: 'E', confidence: 2,
    evidence: 'Não visível. Padrão em guias com eixo sem-fim cruzado.',
    function: 'Acompanha a rosca cruzada do sem-fim, deslocando o carro.',
    location: 'Dentro do carro, encaixada na rosca do sem-fim.',
    related: ['pawlCap', 'worm', 'carriage'],
    geometry: 'pawl', home: { position: [0, LW.y - 0.3, LW.z], rotation: [0, 0, 0] },
    explode: [0, -0.9, 1.6], removalDir: [0, -1, 0], removalDist: 1.6,
  }),

  // ───────────── GRUPO F — INTERNOS ─────────────
  P({
    id: 'bearingH', num: 60, name: 'Rolamento do carretel — lado manivela', group: 'F', confidence: 2, bearing: true,
    evidence: 'Inscrição "BEARING" na tampa (foto 3) e "3BI" sugerem rolamentos; posição PROVÁVEL.',
    function: 'Apoia o eixo do carretel no lado da manivela.',
    location: 'Mancal central da tampa do lado da manivela.',
    related: ['spoolShaft', 'castControl', 'sidePlateHandle'],
    geometry: 'bearing', home: { position: [3.3, 0, 0], rotation: [0, 0, 0] },
    explode: [2.7, 0, 0], removalDir: X, removalDist: 2.2, symmetryAxis: X, flipSymmetric: true, refPhotos: ['ref03'],
  }),
  P({
    id: 'bearingO', num: 61, name: 'Rolamento do carretel — lado oposto', group: 'F', confidence: 2, bearing: true,
    evidence: 'Provável em mecanismos equivalentes (apoio simétrico do eixo). Não visto.',
    function: 'Apoia o eixo do carretel no lado oposto.',
    location: 'Mancal central da tampa oposta.',
    related: ['spoolShaft', 'oppositeCap', 'centrifugalBrake'],
    geometry: 'bearing', home: { position: [-3.3, 0, 0], rotation: [0, 0, 0] },
    explode: [-1.8, 0, 0], removalDir: NX, removalDist: 2.2, symmetryAxis: X, flipSymmetric: true,
  }),
  P({
    id: 'bearing3', num: 62, name: 'Terceiro rolamento (posição a confirmar)', group: 'F', confidence: 3, bearing: true,
    evidence: 'REPRESENTAÇÃO PROVISÓRIA. "3BI" sugere 3 rolamentos; posição colocada no eixo da manivela APENAS como hipótese.',
    function: 'Apoio de eixo (a confirmar).',
    location: 'Hipótese: mancal do eixo da manivela na tampa.',
    related: ['handleShaft', 'sidePlateHandle'],
    geometry: 'bearing', home: { position: [3.62, H.y, H.z], rotation: [0, 0, 0] },
    explode: [2.8, 0, 0], removalDir: X, removalDist: 2.2, symmetryAxis: X, flipSymmetric: true,
  }),
];

export const PART_MAP: Record<string, PartDef> = Object.fromEntries(PARTS.map((p) => [p.id, p]));
