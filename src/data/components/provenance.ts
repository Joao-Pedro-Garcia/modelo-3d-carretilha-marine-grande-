import type { Provenance } from '../../types';

/**
 * AUDITORIA CASTER 200 3BI → CASTER 400 3BI (unidade do proprietário: barra "CA400 3BiL").
 *
 * A — compartilhada e confirmada   B — diferente e confirmada
 * C — precisa de adaptação        D — não confirmada
 *
 * Regra seguida: nenhuma peça da 200 foi ampliada para "virar" 400. Onde só há a C200, a geometria
 * é referência provisória e fica marcada.
 */
type P = Omit<Provenance, 'sources'> & { sources?: string[] };
const pv = (p: P): Provenance => ({ sources: [], ...p });

const SCREW_H = pv({
  status: 'D', c200: 'Não aparecem nas capturas da C200 (há apenas parafusos Phillips pequenos soltos).',
  c400: 'Fotos 2 e 3: 3 parafusos de cabeça serrilhada com fenda na tampa do lado da manivela.',
  docs: '', inference: 'Na C200 os pilares do chassi são tubos ocos; é provável que os parafusos rosqueiem nas pontas dos pilares.',
  diff: 'Sem dados da C200 para comparar.', change: 'Mantidos como na 400 (fotos).', sources: ['own'],
});
const SCREW_O = pv({
  status: 'D', c200: 'c200-04: 11 parafusos Phillips pequenos agrupados (3+3+1+4); não é possível dizer quais são da tampa oposta.',
  c400: 'Foto 6: 4 parafusos Phillips na tampa oposta.', docs: '', inference: '',
  diff: 'Não comparável.', change: 'Mantidos como na 400.', sources: ['own', 'c200'], c200Photos: ['c200-04'],
});

export const PROVENANCE: Record<string, Provenance> = {
  frame: pv({
    status: 'C',
    c200: 'Chassi com dois anéis prateados unidos por pilares tubulares ocos que atravessam os anéis, com o pé fixado entre eles.',
    c400: 'Anéis prateados e pilares cromados visíveis (fotos 1, 2, 5, 7).',
    docs: 'Capacidade 0,40 mm: 190 m (400) × 140 m (200).',
    inference: 'A maior capacidade da 400 exige carretel maior, o que normalmente alarga o chassi. NÃO medido.',
    diff: 'Provável diferença de largura (não confirmada).',
    change: 'Arquitetura da C200 confirmada; largura mantida conforme as fotos da 400 (sem ampliação).',
    sources: ['own', 'c200', 'correafish', 'life200'], c200Photos: ['c200-01', 'c200-05'],
  }),
  sidePlateHandle: pv({
    status: 'C',
    c200: 'Tampa azul em forma de copo, com 4 ressaltos internos de parafuso e o mecanismo da catraca preso por dentro.',
    c400: 'Tampa azul com "5.3:1 GEAR", "BEARING", 3 parafusos serrilhados e botão preto na borda.',
    docs: '', inference: 'Diâmetro da tampa da 400 em relação à 200 não conhecido.',
    diff: 'Não comparável em dimensão.', change: 'Interior passa a abrigar placa-ponte, coroa e catraca conforme a C200.',
    sources: ['own', 'c200'], c200Photos: ['c200-02', 'c200-05'],
  }),
  screwH1: SCREW_H, screwH2: SCREW_H, screwH3: SCREW_H,
  oppositeCap: pv({
    status: 'C', c200: 'Copo azul visto por dentro (não se sabe se é a tampa oposta ou a do lado da manivela).',
    c400: 'Foto 6: logotipo "caster HIGH ENDURANCE REEL", 4 parafusos Phillips, seletor curvo.',
    docs: '', inference: '', diff: 'Não comparável.', change: 'Sem alteração geométrica.', sources: ['own', 'c200'],
  }),
  screwO1: SCREW_O, screwO2: SCREW_O, screwO3: SCREW_O, screwO4: SCREW_O,
  foot: pv({
    status: 'C', c200: 'Pé prateado preso ao chassi entre os anéis.', c400: 'Pé prateado visível.',
    docs: '', inference: 'Comprimento pode acompanhar a largura do chassi.', diff: 'Não medido.',
    change: 'Sem alteração.', sources: ['own', 'c200'], c200Photos: ['c200-01', 'c200-05'],
  }),
  thumbBar: pv({
    status: 'B', c200: 'Barra preta "CA200" com ganchos de encaixe na base.',
    c400: 'Barra preta "CA400 3BiL" (foto 7).', docs: 'Anúncio Netshoes: "Caster 400L (Esquerda) 3BIL".',
    inference: 'Largura provavelmente acompanha o carretel; ganchos de encaixe provavelmente iguais.',
    diff: 'Identificação diferente (confirmada); largura não medida.',
    change: 'Rótulo corrigido para "CA400 3BiL".', sources: ['own', 'c200', 'netshoes'], c200Photos: ['c200-01'],
  }),
  pillarTop: pv({ status: 'C', c200: 'Pilares tubulares ocos do chassi.', c400: 'Barra cromada visível (foto 1).', docs: '', inference: 'Comprimento acompanha a largura do chassi.', diff: 'Não medido.', change: 'Sem alteração.', sources: ['own', 'c200'], c200Photos: ['c200-05'] }),
  pillarBottom: pv({ status: 'C', c200: 'Pilares tubulares ocos do chassi.', c400: 'Barra cromada visível (fotos 2, 5, 7).', docs: '', inference: 'Comprimento acompanha a largura do chassi.', diff: 'Não medido.', change: 'Sem alteração.', sources: ['own', 'c200'], c200Photos: ['c200-05'] }),
  pillarRear: pv({ status: 'D', c200: 'O chassi da C200 tem mais pilares do que os vistos na 400; posições exatas não identificáveis.', c400: 'Sugerida pela foto 1.', docs: '', inference: 'Posição traseira provável.', diff: 'Não comparável.', change: 'Sem alteração.', sources: ['own', 'c200'] }),
  clickerButton: pv({
    status: 'C', c200: 'Botão preto com pino e mola, preso por suporte cromado dentro da tampa.',
    c400: 'Botão preto estriado na borda da tampa do lado da manivela (fotos 2, 4, 5, 7).',
    docs: 'Fichas citam "alarme sonoro".', inference: 'Função de catraca sonora.',
    diff: 'Não comparável em dimensão.', change: 'Função atualizada para "alarme sonoro (provável)"; mecanismo interno acrescentado (peça 64).',
    sources: ['own', 'c200', 'correafish'], c200Photos: ['c200-02', 'c200-05'],
  }),
  sideSelector: pv({ status: 'D', c200: 'Não aparece.', c400: 'Foto 6: seletor preto curvo na borda da tampa oposta.', docs: '', inference: 'Pode ser o ajuste do freio centrífugo — não confirmado.', diff: 'Sem dados.', change: 'Sem alteração.', sources: ['own'] }),
  spool: pv({
    status: 'B', c200: 'Carretel com flanges douradas, eixo passante e pinhão branco junto a uma flange.',
    c400: 'Carretel com flanges douradas e linha cinza.',
    docs: 'Capacidade 0,40 mm: 190 m na 400 × 140 m na 200.',
    inference: 'Carretel da 400 é maior (mais largo e/ou maior diâmetro). Qual dimensão muda NÃO foi confirmado.',
    diff: 'Capacidade diferente (confirmada por fichas).', change: 'Mantidas as proporções das fotos da 400 (C200 não foi ampliada).',
    sources: ['own', 'c200', 'correafish', 'life200'], c200Photos: ['c200-01', 'c200-02'],
  }),
  spoolShaft: pv({ status: 'C', c200: 'Eixo de aço passante, saliente principalmente de um lado.', c400: '', docs: '', inference: 'Comprimento acompanha a largura do carretel.', diff: 'Não medido.', change: 'Sem alteração.', sources: ['c200'], c200Photos: ['c200-02'] }),
  handle: pv({
    status: 'B', c200: 'Braço azul com furos oblongos grandes e furo central RETANGULAR.',
    c400: 'Braço azul com FILEIRA DE FUROS PEQUENOS e curvatura (foto 8).',
    docs: '', inference: 'Furo central provavelmente retangular também na 400 (não visível).',
    diff: 'Padrão de furos diferente (confirmado por foto).',
    change: 'Geometria refeita com a fileira de furos da 400; emblema retirado do braço (pertence à capa, peça 38).',
    sources: ['own', 'c200'], c200Photos: ['c200-03', 'c200-04'],
  }),
  handleKnob1: pv({ status: 'C', c200: 'Manoplas pretas com tampa circular na ponta.', c400: 'Manoplas pretas achatadas.', docs: '', inference: '', diff: 'Formas semelhantes; dimensões não medidas.', change: 'Sem alteração.', sources: ['own', 'c200'], c200Photos: ['c200-03'] }),
  handleKnob2: pv({ status: 'C', c200: 'Manoplas pretas com tampa circular na ponta.', c400: 'Manoplas pretas achatadas.', docs: '', inference: '', diff: 'Formas semelhantes; dimensões não medidas.', change: 'Sem alteração.', sources: ['own', 'c200'], c200Photos: ['c200-03'] }),
  handleNut: pv({ status: 'D', c200: 'Porca sextavada de LATÃO.', c400: 'Não visível (coberta pela capa com emblema).', docs: '', inference: 'Provavelmente igual, pois a capa é igual.', diff: 'Sem dados.', change: 'Material mudado para latão; posição ajustada à pilha da C200.', sources: ['c200'], c200Photos: ['c200-03', 'c200-04'] }),
  handleShaft: pv({ status: 'D', c200: 'Não identificado com certeza (há um pino na placa-ponte e um pino longo numa placa redonda).', c400: '', docs: '', inference: 'Eixo chaveado (furos retangular/oblongo nas peças que encaixam nele).', diff: 'Sem dados.', change: 'Sem alteração.', sources: ['c200', 'inference'] }),
  mainGear: pv({
    status: 'A', c200: 'Coroa grande de NYLON BRANCO.',
    c400: 'Relação "5.3:1 GEAR" gravada na tampa.',
    docs: 'Fichas: 5,3:1 na 200 e na 400. Anúncio de reposição "Engrenagem Caster 400 - 200 - Plus" (intercambiável).',
    inference: '', diff: 'Nenhuma encontrada (mesma relação; peça vendida para os dois).',
    change: 'Material mudado para nylon branco; posição ajustada para dentro da placa-ponte. Número de dentes continua ilustrativo.',
    sources: ['own', 'c200', 'correafish', 'life200', 'mlGear'], c200Photos: ['c200-02'],
  }),
  pinion: pv({ status: 'D', c200: 'Pinhão de NYLON BRANCO no eixo do carretel, junto à flange.', c400: '', docs: 'Mesma relação 5,3:1 nas duas.', inference: 'Se a coroa é intercambiável, o pinhão provavelmente também é — NÃO confirmado.', diff: 'Sem dados da 400.', change: 'Material mudado para nylon branco.', sources: ['c200', 'correafish', 'life200'], c200Photos: ['c200-01', 'c200-02'] }),
  wormGear: pv({ status: 'D', c200: 'Engrenagem de LATÃO na ponta do eixo sem-fim.', c400: '', docs: 'Kits "unha + engrenagem" anunciados para Caster 400/200 (não fica claro qual engrenagem).', inference: 'Acionada pela coroa por dentes laterais ou engrenagem intermediária — não observado.', diff: 'Sem dados.', change: 'Confiança elevada de N3 para N2 (existência vista na C200); material latão.', sources: ['c200', 'mlGearList'], c200Photos: ['c200-01', 'c200-03'] }),
  starDrag: pv({ status: 'C', c200: 'Estrela azul de 5 braços com bucha roscada cromada.', c400: 'Estrela azul de 5 braços (fotos 2, 4, 5, 8).', docs: 'Drag máximo: ~4 kg (200) e ~4–4,5 kg (400), conforme lojas.', inference: '', diff: 'Formas iguais nas fotos; dimensões não medidas.', change: 'Sem alteração de forma.', sources: ['own', 'c200', 'metalpesca400', 'life200'], c200Photos: ['c200-01', 'c200-03'] }),
  castControl: pv({ status: 'C', c200: 'Copo de alumínio (tampa da regulagem).', c400: 'Botão serrilhado prateado (fotos 2, 3, 4, 8).', docs: '', inference: '', diff: 'Não comparável em dimensão.', change: 'Sem alteração.', sources: ['own', 'c200'], c200Photos: ['c200-01', 'c200-03'] }),
  castWasher: pv({ status: 'D', c200: 'Dois discos: um PRETO e um BEGE, junto ao copo da regulagem.', c400: '', docs: '', inference: 'Pastilhas de atrito contra a ponta do eixo.', diff: 'Sem dados.', change: 'Geometria trocada de 1 para 2 discos (preto + bege).', sources: ['c200'], c200Photos: ['c200-01', 'c200-03'] }),
  dragWashers: pv({ status: 'D', c200: '3 arruelas metálicas: 1 de furo redondo + 2 de furo oblongo.', c400: '', docs: '', inference: 'Ficam junto da estrela; não há discos de fibra visíveis nas capturas.', diff: 'Sem dados.', change: 'Antes eram 4 discos fibra/aço inventados; agora 3 arruelas como na C200, entre a tampa e a estrela (posição hipotética).', sources: ['c200'], c200Photos: ['c200-01', 'c200-03', 'c200-05'] }),
  centrifugalBrake: pv({ status: 'C', c200: '2 pastilhas brancas pequenas + 2 buchas de latão.', c400: 'Não visto (tampa oposta não aberta).', docs: 'Freio centrífugo citado para a 400 e a 200.', inference: 'Cubo no eixo do carretel, sob a tampa oposta.', diff: 'Sem dados de forma da 400.', change: 'De 6 blocos ilustrativos para 2 pastilhas (C200); confiança N3 → N2.', sources: ['c200', 'correafish', 'life200'], c200Photos: ['c200-02'] }),
  wormTube: pv({ status: 'C', c200: 'Tubo cromado com rasgo longitudinal.', c400: 'Tubo cromado (fotos 1, 5).', docs: '', inference: 'Comprimento acompanha a largura do chassi.', diff: 'Não medido.', change: 'Sem alteração.', sources: ['own', 'c200'], c200Photos: ['c200-01'] }),
  worm: pv({ status: 'C', c200: 'Eixo de rosca cruzada com bucha de nylon e engrenagem de latão.', c400: '', docs: '', inference: 'Comprimento acompanha a largura do chassi.', diff: 'Não medido.', change: 'Bucha de nylon acrescentada (peça 56).', sources: ['c200'], c200Photos: ['c200-01', 'c200-03'] }),
  carriage: pv({ status: 'C', c200: 'Carro cromado com haste inferior roscada.', c400: 'Carro cromado (foto 1).', docs: '', inference: '', diff: 'Formas semelhantes.', change: 'Sem alteração.', sources: ['own', 'c200'], c200Photos: ['c200-01'] }),
  lineGuideWire: pv({ status: 'C', c200: 'Arame dourado em U no topo do carro.', c400: 'Arame dourado em U (fotos 1, 4, 5, 7).', docs: '', inference: '', diff: 'Formas semelhantes.', change: 'Sem alteração.', sources: ['own', 'c200'], c200Photos: ['c200-01'] }),
  pawlCap: pv({ status: 'C', c200: 'Tampa cromada com fenda, rosqueada na haste do carro.', c400: 'Cilindro cromado sob o carro (foto 1).', docs: '', inference: '', diff: 'Formas semelhantes.', change: 'Confiança N2 → N1 (função vista na C200, peça vista na 400).', sources: ['own', 'c200'], c200Photos: ['c200-01'] }),
  pawl: pv({ status: 'A', c200: 'Pino com ponta afilada.', c400: '', docs: 'Kits "unha + engrenagem" anunciados para Caster 400/200.', inference: '', diff: 'Nenhuma encontrada (anúncio de terceiro).', change: 'Sem alteração.', sources: ['c200', 'mlGearList'], c200Photos: ['c200-01'] }),
  bearingH: pv({ status: 'C', c200: 'Rolamento de esferas em alojamento de latão na placa-ponte triangular.', c400: '"BEARING" gravado na tampa.', docs: '2 rolamentos de esferas + 1 de rolete (400 e 200).', inference: '', diff: 'Configuração igual (fichas); medidas não informadas.', change: 'Movido para o alojamento da placa-ponte (posição da C200).', sources: ['own', 'c200', 'correafish', 'life200'], c200Photos: ['c200-02', 'c200-05'] }),
  bearingO: pv({ status: 'D', c200: 'Não aparece.', c400: '', docs: '2 rolamentos de esferas (400 e 200).', inference: 'Apoio do lado oposto, por simetria.', diff: 'Sem dados.', change: 'Sem alteração.', sources: ['correafish', 'life200', 'inference'] }),
  nutCover: pv({ status: 'C', c200: 'Capa preta com emblema dourado e orelha com furo.', c400: 'Capa preta com emblema dourado no centro da manivela (fotos 3, 8).', docs: '', inference: '', diff: 'Formas semelhantes.', change: 'NOVA peça independente (antes o emblema estava no braço).', sources: ['own', 'c200'], c200Photos: ['c200-03', 'c200-04'] }),
  nutCoverScrew: pv({ status: 'D', c200: 'Orelha da capa com furo; parafusos Phillips pequenos soltos na mesa.', c400: '', docs: '', inference: 'Um parafuso pequeno prende a capa.', diff: 'Sem dados.', change: 'NOVA peça (hipótese da C200).', sources: ['c200'], c200Photos: ['c200-04'] }),
  lockWasher: pv({ status: 'D', c200: 'Disco metálico com marca em "C".', c400: '', docs: '', inference: 'Trava da porca.', diff: 'Sem dados.', change: 'NOVA peça (C200, provisória).', sources: ['c200'], c200Photos: ['c200-03', 'c200-04'] }),
  handleWasher: pv({ status: 'D', c200: 'Arruela fina redonda junto à porca.', c400: '', docs: '', inference: '', diff: 'Sem dados.', change: 'NOVA peça (C200, provisória).', sources: ['c200'], c200Photos: ['c200-03', 'c200-04'] }),
  rectPlate: pv({ status: 'D', c200: 'Placa oval com furo retangular.', c400: '', docs: '', inference: 'Espaçador chaveado entre estrela e manivela.', diff: 'Sem dados.', change: 'NOVA peça (C200, provisória).', sources: ['c200'], c200Photos: ['c200-03', 'c200-05'] }),
  rollerBearing: pv({ status: 'D', c200: 'Não identificado com certeza nas capturas.', c400: '', docs: '1 rolamento de rolete; "anti-reverso infinito" (400). 200 também tem 1 rolete.', inference: 'Fica no eixo da manivela (padrão de anti-reverso infinito).', diff: 'Configuração igual (fichas); posição e medidas não confirmadas.', change: 'Substitui a catraca anti-retorno e o "3º rolamento" hipotéticos da versão anterior.', sources: ['correafish', 'isca', 'life200', 'inference'] }),
  bridgePlate: pv({ status: 'D', c200: 'Placa triangular com pino e rolamento em alojamento de latão.', c400: '', docs: '', inference: 'Mesma arquitetura na 400 é provável, não confirmada.', diff: 'Sem dados.', change: 'NOVA peça (geometria da C200, provisória).', sources: ['c200'], c200Photos: ['c200-02', 'c200-05'] }),
  clickerMech: pv({ status: 'D', c200: 'Conjunto preto com pino e suporte cromado dentro da tampa.', c400: '', docs: 'Alarme sonoro citado nas fichas.', inference: '', diff: 'Sem dados.', change: 'NOVA peça (C200, provisória).', sources: ['c200'], c200Photos: ['c200-02', 'c200-05'] }),
  clutchCam: pv({ status: 'D', c200: 'Placa curva (meia-lua) com furos, alavanca e mola.', c400: '', docs: '', inference: 'Came da embreagem ligada à barra de polegar.', diff: 'Sem dados.', change: 'NOVA peça (C200, provisória; função inferida).', sources: ['c200', 'inference'], c200Photos: ['c200-02'] }),
  pinionYoke: pv({ status: 'D', c200: 'Disco metálico com 2 molas pequenas.', c400: '', docs: '', inference: 'Garfo do pinhão.', diff: 'Sem dados.', change: 'NOVA peça (C200, provisória; função inferida).', sources: ['c200', 'inference'], c200Photos: ['c200-02'] }),
  wormBushing: pv({ status: 'D', c200: 'Bucha de nylon branca no sem-fim.', c400: '', docs: '', inference: '', diff: 'Sem dados.', change: 'NOVA peça (C200, provisória).', sources: ['c200'], c200Photos: ['c200-01', 'c200-03'] }),
};

/** Itens vistos nas capturas da C200 que NÃO foram identificados e por isso NÃO foram modelados. */
export const UNIDENTIFIED_C200 = [
  { item: '3 buchas cilíndricas pretas', photos: ['c200-02'], note: 'Função desconhecida (talvez buchas dos pilares ou da barra de polegar).' },
  { item: 'Disco metálico oxidado com relevos circulares', photos: ['c200-01', 'c200-02'], note: 'Aparece junto à ponta do eixo do carretel; função desconhecida.' },
  { item: 'Peça de nylon branco com recortes (forma de estrela/came)', photos: ['c200-01', 'c200-02'], note: 'Pode ser parte da embreagem ou do freio — não identificada.' },
  { item: 'Placa redonda prateada com furo central revestido de latão, pino de aço longo e bucha de latão', photos: ['c200-03', 'c200-04'], note: 'Pode ser a placa de mecanismo do chassi (lado da manivela). Não modelada para não duplicar o anel do chassi sem confirmação.' },
  { item: '2 buchas pequenas de latão', photos: ['c200-02'], note: 'Junto às pastilhas brancas; provavelmente pertencem ao freio centrífugo.' },
  { item: '11 parafusos Phillips pequenos (grupos 3+3+1+4)', photos: ['c200-04'], note: 'Não é possível atribuir cada grupo a uma peça.' },
];

/** Procedência de uma peça; peças repetidas (screwH2, screwO3…) usam o registro do primeiro item. */
export function provenanceOf(id: string): Provenance | undefined {
  return PROVENANCE[id] ?? PROVENANCE[id.replace(/\d+$/, '1')];
}

export const STATUS_LABEL: Record<Provenance['status'], string> = {
  A: 'A — compartilhada e confirmada',
  B: 'B — diferente e confirmada',
  C: 'C — precisa de adaptação',
  D: 'D — não confirmada',
};
export const STATUS_COLOR: Record<Provenance['status'], string> = {
  A: '#3fb950', B: '#58a6ff', C: '#d29922', D: '#a371f7',
};
