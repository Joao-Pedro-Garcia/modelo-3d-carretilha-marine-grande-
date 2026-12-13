import type { DisassemblyStep } from '../../types';

/**
 * Sequência de DESMONTAGEM.
 * - `blockedBy` = peças que precisam ter sido retiradas antes (dependência mecânica).
 * - `virtual: true` = DEMONSTRAÇÃO VIRTUAL: ordem/peça não confirmada na sua unidade.
 * Nenhum torque, medida ou especificação de lubrificação é informado: não há documentação confirmada.
 * A montagem é derivada automaticamente invertendo esta sequência (ver assembly-sequence/derive.ts).
 */
export const DISASSEMBLY_STEPS: DisassemblyStep[] = [
  {
    id: 'D01', title: 'Retirar a porca da manivela', parts: ['handleNut'], blockedBy: [], confidence: 2,
    instructions: 'Verifique se há placa/trava ou emblema cobrindo a porca. Se houver, registre com foto antes de retirar. Desrosqueie a porca no sentido anti-horário (olhando de frente para a manivela) — confirme na peça real.',
    fitNotes: 'A porca rosqueia na ponta do eixo da manivela e prende o braço contra a estrela.',
  },
  {
    id: 'D02', title: 'Retirar a manivela dupla (com manoplas)', parts: ['handle', 'handleKnob1', 'handleKnob2'], blockedBy: ['handleNut'], confidence: 1,
    instructions: 'Puxe o braço da manivela para fora, alinhado ao eixo. Fotografe a orientação do braço (posição do emblema dourado) antes.',
    fitNotes: 'O furo do braço costuma ter formato que trava no eixo (não redondo) — confirme o formato e registre.',
  },
  {
    id: 'D03', title: 'Retirar a estrela de fricção', parts: ['starDrag'], blockedBy: ['handle'], confidence: 1,
    instructions: 'Desrosqueie a estrela. Observe se há arruelas/molas sob ela e REGISTRE A ORDEM E O SENTIDO de cada uma (fotografe).',
    fitNotes: 'A estrela rosqueia no eixo da manivela e comprime os discos de fricção.',
  },
  {
    id: 'D04', title: 'Retirar o botão de regulagem do carretel', parts: ['castControl', 'castWasher'], blockedBy: [], confidence: 2,
    instructions: 'Desrosqueie o botão serrilhado. Atenção à pastilha/arruela interna (pode cair).',
    fitNotes: 'O botão rosqueia sobre o mancal central; a pastilha encosta na ponta do eixo do carretel.',
  },
  {
    id: 'D05', title: 'Soltar os 3 parafusos da tampa do lado da manivela', parts: ['screwH1', 'screwH2', 'screwH3'], blockedBy: [], confidence: 1,
    instructions: 'Solte os 3 parafusos serrilhados (com fenda). Guarde-os juntos e identifique a posição de cada um.',
    fitNotes: 'Os parafusos atravessam a tampa e rosqueiam na estrutura (anel lateral).',
  },
  {
    id: 'D06', title: 'Retirar a tampa do lado da manivela', parts: ['sidePlateHandle', 'clickerButton'], blockedBy: ['screwH1', 'screwH2', 'screwH3', 'starDrag', 'castControl'], confidence: 2,
    instructions: 'Puxe a tampa para fora, mantendo-a alinhada ao eixo, sem forçar. Em mecanismos equivalentes a tampa pode sair com a manivela montada; aqui a manivela foi retirada antes para clareza. FOTOGRAFE o interior imediatamente.',
    fitNotes: 'A tampa encaixa no anel lateral da estrutura; o botão preto estriado sai junto com ela.',
  },
  {
    id: 'D07', title: 'Retirar os discos de fricção', parts: ['dragWashers'], blockedBy: ['sidePlateHandle', 'starDrag'], confidence: 2, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — quantidade, ordem e posição dos discos não confirmadas. Registre a ordem real com fotos, disco por disco.',
    fitNotes: 'Discos empilhados no eixo da manivela, junto à engrenagem principal.',
  },
  {
    id: 'D08', title: 'Retirar a engrenagem principal e o eixo da manivela', parts: ['mainGear', 'handleShaft'], blockedBy: ['dragWashers', 'handle', 'handleNut'], confidence: 2, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — fixação real da engrenagem não confirmada. Observe o engrenamento com o pinhão antes de retirar.',
    fitNotes: 'A coroa engrena no pinhão (relação 5,3:1 confirmada).',
  },
  {
    id: 'D09', title: 'Retirar o sistema anti-retorno', parts: ['antiReverse'], blockedBy: ['mainGear'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — tipo e posição do anti-retorno NÃO confirmados. Fotografe a orientação de qualquer lingueta/mola.',
    fitNotes: 'Representação provisória.',
  },
  {
    id: 'D10', title: 'Retirar o terceiro rolamento (hipótese)', parts: ['bearing3'], blockedBy: ['handleShaft', 'sidePlateHandle'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — a posição deste rolamento é hipótese. Corrija após inspecionar a peça real.',
    fitNotes: 'Representação provisória.',
  },
  {
    id: 'D11', title: 'Retirar o pinhão', parts: ['pinion'], blockedBy: ['sidePlateHandle', 'mainGear'], confidence: 2, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — fixação do pinhão e ligação com a barra de polegar (embreagem) não confirmadas. Registre o garfo/mola da embreagem, se houver.',
    fitNotes: 'O pinhão envolve o eixo do carretel e engrena na coroa.',
  },
  {
    id: 'D12', title: 'Retirar o rolamento do carretel (lado manivela)', parts: ['bearingH'], blockedBy: ['sidePlateHandle', 'castControl', 'castWasher'], confidence: 2, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — confirme como o rolamento é retido (anel elástico, encaixe) antes de forçar.',
    fitNotes: 'Mancal central da tampa do lado da manivela.',
  },
  {
    id: 'D13', title: 'Retirar a engrenagem do sem-fim', parts: ['wormGear'], blockedBy: ['sidePlateHandle'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — cadeia de acionamento da guia de linha não observada.',
    fitNotes: 'Representação provisória.',
  },
  {
    id: 'D14', title: 'Soltar os 4 parafusos Phillips da tampa oposta', parts: ['screwO1', 'screwO2', 'screwO3', 'screwO4'], blockedBy: [], confidence: 1,
    instructions: 'Use chave Phillips do tamanho correto para não espanar. Guarde os 4 parafusos juntos.',
    fitNotes: 'Parafusos na borda da face da tampa oposta.',
  },
  {
    id: 'D15', title: 'Retirar a tampa oposta', parts: ['oppositeCap', 'sideSelector'], blockedBy: ['screwO1', 'screwO2', 'screwO3', 'screwO4'], confidence: 2,
    instructions: 'Retire a tampa com cuidado. NÃO está confirmado se sai a tampa inteira ou só a capa com o logotipo — observe e registre com foto.',
    fitNotes: 'O seletor preto curvo sai junto com a tampa (a confirmar).',
  },
  {
    id: 'D16', title: 'Retirar o freio de lançamento (se existir)', parts: ['centrifugalBrake'], blockedBy: ['oppositeCap'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — existência e tipo do freio NÃO confirmados. Fotografe a posição de blocos/pinos antes de mexer.',
    fitNotes: 'Representação provisória na ponta do eixo do carretel.',
  },
  {
    id: 'D17', title: 'Retirar o rolamento do carretel (lado oposto)', parts: ['bearingO'], blockedBy: ['oppositeCap', 'centrifugalBrake'], confidence: 2, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — confirme a retenção do rolamento antes de retirar.',
    fitNotes: 'Mancal central da tampa oposta.',
  },
  {
    id: 'D18', title: 'Retirar o carretel com o eixo', parts: ['spool', 'spoolShaft'], blockedBy: ['sidePlateHandle', 'pinion', 'centrifugalBrake', 'bearingH'], confidence: 2,
    instructions: 'Retire o carretel pelo lado da manivela, alinhado ao eixo, sem bater as flanges na estrutura. A dependência do freio (lado oposto) é PROVÁVEL.',
    fitNotes: 'O eixo do carretel apoia-se nos rolamentos laterais; o pinhão acopla na ponta do lado da manivela.',
  },
  {
    id: 'D19', title: 'Retirar a tampa da lingueta (carro da guia)', parts: ['pawlCap'], blockedBy: [], confidence: 2,
    instructions: 'Desrosqueie a tampa cilíndrica do carro. A lingueta pode cair: trabalhe sobre um recipiente.',
    fitNotes: 'A tampa rosqueia no carro e retém a lingueta.',
  },
  {
    id: 'D20', title: 'Retirar a lingueta da guia', parts: ['pawl'], blockedBy: ['pawlCap'], confidence: 2,
    instructions: 'Retire a lingueta e FOTOGRAFE o sentido (a ponta curva acompanha a rosca do sem-fim).',
    fitNotes: 'A lingueta encaixa na rosca cruzada pelo rasgo do tubo.',
  },
  {
    id: 'D21', title: 'Retirar o carro da guia com o passador', parts: ['carriage', 'lineGuideWire'], blockedBy: ['pawl', 'sidePlateHandle', 'wormGear'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — a forma real de liberar o carro do tubo não foi confirmada.',
    fitNotes: 'O carro desliza sobre o tubo da guia.',
  },
  {
    id: 'D22', title: 'Retirar o eixo sem-fim', parts: ['worm'], blockedBy: ['carriage', 'pawl', 'wormGear'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — fixação do sem-fim não confirmada.',
    fitNotes: 'O sem-fim gira dentro do tubo da guia.',
  },
];
