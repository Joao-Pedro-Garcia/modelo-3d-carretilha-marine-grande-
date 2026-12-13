import type { PhotoMeta } from '../../types';

const C200_NOTE = 'Caster 200 (vídeo de terceiros) — referência de arquitetura, NÃO é a unidade 400.';
const c200 = (id: string, file: string, name: string, partId: string, nearby: string): PhotoMeta => ({
  id, name: `[C200] ${name}`, type: 'image/jpeg', createdAt: 0, builtin: true, model: '200',
  url: `references/caster200/${file}`, stepId: '', partId,
  position: 'Captura de vídeo de terceiros (peças desmontadas sobre a mesa).', orientation: '—', nearby, notes: C200_NOTE,
});

/** Capturas da Caster 200 3BI usadas apenas como referência de arquitetura. */
export const C200_PHOTOS: PhotoMeta[] = [
  c200('c200-01', 'c200-01-pecas-gerais.jpg', 'Peças gerais', 'frame', 'Chassi, carretel, coroa e pinhão de nylon branco, sem-fim, carro da guia, buchas.'),
  c200('c200-02', 'c200-02-placa-ponte-tampa-carretel.jpg', 'Placa-ponte, tampa e carretel', 'bridgePlate', 'Placa triangular, tampa azul, carretel, pastilhas brancas do freio, buchas.'),
  c200('c200-03', 'c200-03-estrela-manivela-placa.jpg', 'Estrela, manivela e placa', 'starDrag', 'Estrela, manivela com manoplas, placa redonda, arruelas.'),
  c200('c200-04', 'c200-04-porca-capa-parafusos.jpg', 'Porca, capa e parafusos', 'handleNut', 'Porca sextavada, capa da porca, arruelas, 11 parafusos Phillips.'),
  c200('c200-05', 'c200-05-chassi-tampa-ponte.jpg', 'Chassi, tampa e ponte', 'frame', 'Chassi com pilares tubulares, tampa, placa-ponte.'),
];

/** Fotografias reais fornecidas pelo proprietário (copiadas sem alteração para /public/references). */
export const REFERENCE_PHOTOS: PhotoMeta[] = [
  {
    id: 'ref01', name: 'Frontal — guia de linha', type: 'image/jpeg', createdAt: 0, builtin: true,
    url: 'references/ref-01-frontal-guia-linha.jpg', stepId: '', partId: 'carriage',
    position: 'Vista frontal, carretilha invertida (pé para cima).',
    orientation: 'Lado da manivela à direita da imagem.',
    nearby: 'Carro da guia, passador de latão em U, tubo cromado, barras, barra de polegar (texto CA400 3BI espelhado), carretel com flanges douradas.',
    notes: 'Confirma: carro da guia cromado com tampa cilíndrica, passador de arame dourado em U duplo, tubo cromado, flanges douradas do carretel.',
  },
  {
    id: 'ref02', name: 'Lateral — lado da manivela', type: 'image/jpeg', createdAt: 0, builtin: true,
    url: 'references/ref-02-lateral-manivela.jpg', stepId: '', partId: 'sidePlateHandle',
    position: 'Vista lateral-frontal, carretilha na posição normal.',
    orientation: 'Manivela à esquerda da imagem.',
    nearby: 'Tampa azul, parafusos serrilhados, botão serrilhado de regulagem, estrela azul, botão preto estriado, barra inferior cromada, pé.',
    notes: 'Confirma: parafusos serrilhados da tampa, botão de regulagem serrilhado, estrela azul, botão preto estriado na borda da tampa.',
  },
  {
    id: 'ref03', name: 'Tampa do lado da manivela — 5.3:1', type: 'image/jpeg', createdAt: 0, builtin: true,
    url: 'references/ref-03-tampa-manivela-5-3.jpg', stepId: '', partId: 'sidePlateHandle',
    position: 'Vista de face da tampa do lado da manivela.',
    orientation: 'Eixo do carretel perpendicular à imagem.',
    nearby: 'Braço da manivela com furos e emblema dourado, 3 parafusos com fenda, inscrição "5.3:1 GEAR" e "BEARING".',
    notes: 'Confirma: relação 5,3:1, 3 parafusos da tampa (cabeça com fenda), emblema dourado na manivela, inscrição BEARING.',
  },
  {
    id: 'ref04', name: 'Superior — CA400 3BI', type: 'image/jpeg', createdAt: 0, builtin: true,
    url: 'references/ref-04-superior-ca400-3bi.jpg', stepId: '', partId: 'thumbBar',
    position: 'Vista superior, próxima ao lado da manivela.',
    orientation: 'Lado da manivela à direita da imagem.',
    nearby: 'Barra de polegar preta (CA400 3BI), botão preto estriado no topo da tampa, botão serrilhado, eixo da manivela, guia de linha.',
    notes: 'Confirma: identificação CA400 3Bi… na barra de polegar (a foto ref-07 mostra o texto completo: "CA400 3BiL" — versão L, esquerda); carretel com fita protetora na foto.',
  },
  {
    id: 'ref05', name: 'Geral — lado da manivela', type: 'image/jpeg', createdAt: 0, builtin: true,
    url: 'references/ref-05-geral-manivela.jpg', stepId: '', partId: 'handle',
    position: 'Vista geral 3/4 superior.',
    orientation: 'Manivela à direita da imagem.',
    nearby: 'Manivela dupla, manoplas pretas, estrela azul, guia de linha, barra de polegar.',
    notes: 'Confirma: manivela dupla com manoplas pretas e estrela de fricção azul atrás do braço.',
  },
  {
    id: 'ref06', name: 'Tampa oposta — Caster', type: 'image/jpeg', createdAt: 0, builtin: true,
    url: 'references/ref-06-tampa-oposta-caster.jpg', stepId: '', partId: 'oppositeCap',
    position: 'Vista de face da tampa do lado oposto à manivela.',
    orientation: 'Eixo do carretel perpendicular à imagem.',
    nearby: '4 parafusos Phillips, logotipo "caster HIGH ENDURANCE REEL", seletor preto curvo na borda.',
    notes: 'Confirma: 4 parafusos Phillips, seletor preto curvo. O que existe sob esta tampa NÃO está confirmado.',
  },
  {
    id: 'ref07', name: 'Barra de polegar — "CA400 3BiL"', type: 'image/jpeg', createdAt: 0, builtin: true, model: '400',
    url: 'references/ref-07-ca400-3bil-barra-polegar.jpg', stepId: '', partId: 'thumbBar',
    position: 'Vista superior da barra de polegar.',
    orientation: 'Texto legível da esquerda para a direita.',
    nearby: 'Barra de polegar preta, tampas laterais azuis, carretel.',
    notes: 'Confirma o texto completo "CA400 3BiL": a unidade é a versão L (manivela à esquerda) da Caster 400 3BI.',
  },
  {
    id: 'ref08', name: 'Cubo da manivela — capa preta com emblema', type: 'image/jpeg', createdAt: 0, builtin: true, model: '400',
    url: 'references/ref-08-manivela-capa-emblema.jpg', stepId: 'D02', partId: 'nutCover',
    position: 'Vista de face do cubo da manivela.',
    orientation: 'Eixo da manivela perpendicular à imagem.',
    nearby: 'Braço azul da manivela com fileira de furos pequenos, capa preta oval com emblema dourado.',
    notes: 'Confirma: o emblema dourado fica numa capa preta separada que cobre a porca (não no braço). Confirma a fileira de furos pequenos no braço.',
  },
  ...C200_PHOTOS,
];
