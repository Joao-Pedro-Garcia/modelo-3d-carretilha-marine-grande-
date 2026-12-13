import type { DisassemblyStep } from '../../types';

/**
 * Sequência de DESMONTAGEM — adaptada da Caster 200 3BI (vídeo de terceiros) para a Caster 400.
 * - `blockedBy` = peças que precisam ter sido retiradas antes (dependência mecânica).
 * - `virtual: true` = DEMONSTRAÇÃO VIRTUAL: ordem/peça observada só na C200 ou inferida; não confirmada na sua unidade 400.
 * Nenhum torque, medida ou especificação de lubrificação é informado: não há documentação confirmada.
 * A montagem é derivada automaticamente invertendo esta sequência (ver assembly-sequence/derive.ts).
 */
export const DISASSEMBLY_STEPS: DisassemblyStep[] = [
  {
    id: 'D01', title: 'Soltar o parafuso da capa da porca', parts: ['nutCoverScrew'], blockedBy: [], confidence: 2,
    instructions: 'Solte o parafuso pequeno que prende a capa preta com o emblema dourado. Parafuso visto na C200 — confirme na sua 400 (foto ref-08 mostra a capa).',
    fitNotes: 'Na C200 o parafuso atravessa a aba da capa e rosqueia no braço da manivela.',
  },
  {
    id: 'D02', title: 'Retirar a capa da porca (emblema)', parts: ['nutCover'], blockedBy: ['nutCoverScrew'], confidence: 1,
    instructions: 'Retire a capa preta com o emblema dourado, puxando-a para fora alinhada ao eixo.',
    fitNotes: 'A capa cobre a porca da manivela (confirmada na sua 400, foto ref-08).',
  },
  {
    id: 'D03', title: 'Retirar a arruela-trava', parts: ['lockWasher'], blockedBy: ['nutCover'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — vista na C200. Fotografe o sentido da arruela antes de retirar.',
    fitNotes: 'Impede a porca de afrouxar (função provável).',
  },
  {
    id: 'D04', title: 'Retirar a porca da manivela', parts: ['handleNut'], blockedBy: ['lockWasher', 'nutCover'], confidence: 2,
    instructions: 'Desrosqueie a porca sextavada. Confirme o sentido da rosca na peça real antes de forçar.',
    fitNotes: 'A porca rosqueia na ponta do eixo da manivela e prende o braço.',
  },
  {
    id: 'D05', title: 'Retirar a arruela fina', parts: ['handleWasher'], blockedBy: ['handleNut'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — arruela vista na C200; confirme a existência na 400.',
    fitNotes: 'Fica entre a porca e o braço da manivela.',
  },
  {
    id: 'D06', title: 'Retirar a manivela dupla (com manoplas)', parts: ['handle', 'handleKnob1', 'handleKnob2'], blockedBy: ['handleWasher', 'handleNut'], confidence: 1,
    instructions: 'Puxe o braço da manivela para fora, alinhado ao eixo. Fotografe a orientação antes.',
    fitNotes: 'O furo central do braço trava no eixo (formato não redondo na C200 — confirmar na 400).',
  },
  {
    id: 'D07', title: 'Retirar a placa espaçadora de furo retangular', parts: ['rectPlate'], blockedBy: ['handle'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — peça vista na C200. Registre a orientação.',
    fitNotes: 'Encaixa no eixo achatado entre o braço e a estrela.',
  },
  {
    id: 'D08', title: 'Retirar a estrela de fricção', parts: ['starDrag'], blockedBy: ['rectPlate', 'handle'], confidence: 1,
    instructions: 'Desrosqueie a estrela azul.',
    fitNotes: 'A estrela rosqueia no eixo da manivela e comprime as arruelas de fricção.',
  },
  {
    id: 'D09', title: 'Retirar as arruelas sob a estrela', parts: ['dragWashers'], blockedBy: ['starDrag'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — na C200 aparecem 1 arruela de furo redondo + 2 de furo oblongo. REGISTRE A ORDEM E O SENTIDO de cada uma com fotos.',
    fitNotes: 'Empilhadas no eixo da manivela, sob a estrela.',
  },
  {
    id: 'D10', title: 'Retirar o botão de regulagem do carretel', parts: ['castControl', 'castWasher'], blockedBy: [], confidence: 2,
    instructions: 'Desrosqueie o botão serrilhado. Atenção aos discos de atrito internos (na C200: um preto e um bege) — podem cair.',
    fitNotes: 'O botão rosqueia sobre o mancal central; os discos encostam na ponta do eixo do carretel.',
  },
  {
    id: 'D11', title: 'Soltar os 3 parafusos da tampa do lado da manivela', parts: ['screwH1', 'screwH2', 'screwH3'], blockedBy: [], confidence: 1,
    instructions: 'Solte os 3 parafusos serrilhados (com fenda). Guarde-os juntos e identifique a posição de cada um.',
    fitNotes: 'Os parafusos atravessam a tampa e rosqueiam na estrutura.',
  },
  {
    id: 'D12', title: 'Retirar a tampa do lado da manivela', parts: ['sidePlateHandle', 'clickerButton', 'clickerMech'], blockedBy: ['screwH1', 'screwH2', 'screwH3', 'castControl', 'dragWashers'], confidence: 2,
    instructions: 'Puxe a tampa para fora, alinhada ao eixo, sem forçar. O botão do alarme e seu mecanismo saem com ela. FOTOGRAFE o interior imediatamente.',
    fitNotes: 'Na C200 a tampa sai depois de manivela, estrela e arruelas; o rolamento de roletes fica no ressalto da tampa (provável).',
  },
  {
    id: 'D13', title: 'Retirar o rolamento de roletes (anti-reverso)', parts: ['rollerBearing'], blockedBy: ['sidePlateHandle'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — a ficha técnica confirma 1 rolamento de roletes; a posição é inferida. Ele é unidirecional: MARQUE o lado antes de retirar.',
    fitNotes: 'Anti-reverso infinito no eixo da manivela.',
  },
  {
    id: 'D14', title: 'Retirar a placa-ponte com o rolamento do carretel', parts: ['bridgePlate', 'bearingH'], blockedBy: ['sidePlateHandle'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — placa triangular vista na C200. Confirme como o rolamento é retido antes de forçar.',
    fitNotes: 'A placa apoia o rolamento do carretel e o eixo da manivela.',
  },
  {
    id: 'D15', title: 'Retirar a coroa e o eixo da manivela', parts: ['mainGear', 'handleShaft'], blockedBy: ['bridgePlate', 'rollerBearing', 'starDrag'], confidence: 2, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — observe o engrenamento com o pinhão antes de retirar. Coroa de nylon branco (C200; peça de reposição anunciada como comum à 200/400).',
    fitNotes: 'A coroa engrena no pinhão (relação 5,3:1 confirmada).',
  },
  {
    id: 'D16', title: 'Retirar o pinhão e o disco com molas', parts: ['pinion', 'pinionYoke'], blockedBy: ['bridgePlate', 'mainGear'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — registre a posição das 2 molas antes de retirar.',
    fitNotes: 'O pinhão desliza no eixo do carretel acionado pela barra de polegar (embreagem).',
  },
  {
    id: 'D17', title: 'Retirar a placa-came da embreagem', parts: ['clutchCam'], blockedBy: ['pinion'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — peça em meia-lua vista na C200. Fotografe a orientação.',
    fitNotes: 'Converte o movimento da barra de polegar em deslocamento do pinhão (inferência).',
  },
  {
    id: 'D18', title: 'Retirar a engrenagem do sem-fim e a bucha', parts: ['wormGear', 'wormBushing'], blockedBy: ['sidePlateHandle', 'mainGear'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — cadeia de acionamento da guia não observada na sua 400.',
    fitNotes: 'A engrenagem de latão aciona o sem-fim da guia de linha.',
  },
  {
    id: 'D19', title: 'Soltar os 4 parafusos Phillips da tampa oposta', parts: ['screwO1', 'screwO2', 'screwO3', 'screwO4'], blockedBy: [], confidence: 1,
    instructions: 'Use chave Phillips do tamanho correto para não espanar.',
    fitNotes: 'Parafusos na borda da face da tampa oposta.',
  },
  {
    id: 'D20', title: 'Retirar a tampa oposta', parts: ['oppositeCap', 'sideSelector'], blockedBy: ['screwO1', 'screwO2', 'screwO3', 'screwO4'], confidence: 2,
    instructions: 'Retire a tampa com cuidado e fotografe o interior.',
    fitNotes: 'O seletor preto curvo sai junto com a tampa (a confirmar).',
  },
  {
    id: 'D21', title: 'Retirar o freio centrífugo', parts: ['centrifugalBrake'], blockedBy: ['oppositeCap'], confidence: 2, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — freio centrífugo citado na ficha da 400; na C200 tem 2 pastilhas. Fotografe a posição das pastilhas antes.',
    fitNotes: 'Montado na ponta do eixo do carretel, lado oposto.',
  },
  {
    id: 'D22', title: 'Retirar o rolamento do carretel (lado oposto)', parts: ['bearingO'], blockedBy: ['oppositeCap', 'centrifugalBrake'], confidence: 2, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — confirme a retenção do rolamento antes de retirar.',
    fitNotes: 'Mancal central da tampa oposta.',
  },
  {
    id: 'D23', title: 'Retirar o carretel com o eixo', parts: ['spool', 'spoolShaft'], blockedBy: ['sidePlateHandle', 'pinion', 'centrifugalBrake', 'bearingH'], confidence: 2,
    instructions: 'Retire o carretel alinhado ao eixo, sem bater as flanges na estrutura.',
    fitNotes: 'O eixo apoia-se nos rolamentos laterais; o pinhão acopla na ponta do lado da manivela.',
  },
  {
    id: 'D24', title: 'Retirar a tampa da lingueta (carro da guia)', parts: ['pawlCap'], blockedBy: [], confidence: 1,
    instructions: 'Desrosqueie a tampa cilíndrica do carro. A lingueta pode cair: trabalhe sobre um recipiente.',
    fitNotes: 'A tampa rosqueia no carro e retém a lingueta.',
  },
  {
    id: 'D25', title: 'Retirar a lingueta (unha) da guia', parts: ['pawl'], blockedBy: ['pawlCap'], confidence: 2,
    instructions: 'Retire a unha e FOTOGRAFE o sentido (a ponta curva acompanha a rosca do sem-fim).',
    fitNotes: 'A unha encaixa na rosca cruzada pelo rasgo do tubo.',
  },
  {
    id: 'D26', title: 'Retirar o carro da guia com o passador', parts: ['carriage', 'lineGuideWire'], blockedBy: ['pawl', 'sidePlateHandle', 'wormGear'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — a forma real de liberar o carro do tubo não foi confirmada.',
    fitNotes: 'O carro desliza sobre o tubo da guia.',
  },
  {
    id: 'D27', title: 'Retirar o eixo sem-fim', parts: ['worm'], blockedBy: ['carriage', 'pawl', 'wormGear', 'wormBushing'], confidence: 3, virtual: true,
    instructions: 'DEMONSTRAÇÃO VIRTUAL — fixação do sem-fim não confirmada.',
    fitNotes: 'O sem-fim gira dentro do tubo da guia.',
  },
];
