/**
 * Fontes usadas na auditoria Caster 200 → 400.
 * ATENÇÃO: as páginas de lojas não puderam ser abertas neste ambiente (rede restrita);
 * os dados vieram dos resumos dos resultados de busca. Confirme abrindo os links.
 */
export interface Source { id: string; label: string; url?: string; kind: 'proprietario' | 'c200' | 'loja' | 'inferencia' }

export const SOURCES: Record<string, Source> = {
  own: { id: 'own', kind: 'proprietario', label: 'Fotos da unidade do proprietário (barra "CA400 3BiL") — ref-01 a ref-08' },
  c200: { id: 'c200', kind: 'c200', label: 'Capturas de vídeo de desmontagem de uma Caster 200 3BI (terceiros) — c200-01 a c200-05' },
  correafish: { id: 'correafish', kind: 'loja', label: 'Corrêa Fish — Caster 400‑3BI: 2 rolamentos de esferas + 1 de rolete; 0,40 mm/190 m; 5,3:1', url: 'https://www.correafish.com.br/carretilha-ms-caster-400-3bi-18' },
  isca: { id: 'isca', kind: 'loja', label: 'Iscas e Companhia — Caster 400 3BI: 3 rolamentos, anti-reverso infinito, 5,3:1', url: 'https://www.iscaecompanhia.com.br/p/Carretilha-Marine-Sports-Caster-400-3BI/1338/35/3/' },
  netshoes: { id: 'netshoes', kind: 'loja', label: 'Netshoes — "Caster 400L Marine Sports (Esquerda) 3BIL"', url: 'https://www.netshoes.com.br/carretilha-caster-400l-marine-sports-esquerda-3bil-ATY-0076-008' },
  metalpesca400: { id: 'metalpesca400', kind: 'loja', label: 'Metal Pesca — Caster 400, 3 rolamentos, drag 4 kg', url: 'https://www.metalpesca.com.br/carretilha-de-pesca/carretilha-caster-400-marine-sports-drag-4kg-3-rolamentos' },
  agro400: { id: 'agro400', kind: 'loja', label: 'Agropecuária Parceria — Caster 400', url: 'https://agroparceria.com.br/loja/produto/carretilha-marine-sports-caster-400/' },
  life200: { id: 'life200', kind: 'loja', label: 'Life Pesca — Caster 200: 3 rolamentos (2 esferas + 1 rolete), 5,3:1, freio centrífugo', url: 'https://www.lifepesca.com.br/carretilhas/perfil-alto/carretilha-perfil-alto-marine-sports-caster-200-3-rolamentos' },
  solimoes200: { id: 'solimoes200', kind: 'loja', label: 'Casa de Pesca Solimões — Caster 200', url: 'https://www.casadepescasolimoes.com.br/carretilha-marine-sports-caster-200-direita-p703' },
  pescaecia200: { id: 'pescaecia200', kind: 'loja', label: 'Pesca e Cia — Caster 3R 200BIL', url: 'https://www.pescaeciashop.com.br/pesca/carretilhas/carretilhas-perfil-alto/carretilha-marine-sports-caster-3r-200bil-drag-4kg-3rol/' },
  mlGear: { id: 'mlGear', kind: 'loja', label: 'Mercado Livre — "Engrenagem Reposição Caster 400 - 200 - Plus" (anúncio de terceiro)', url: 'https://produto.mercadolivre.com.br/MLB-691109152-engrenagem-reposico-caster-400-200-plus-marine-sports-_JM' },
  mlGearList: { id: 'mlGearList', kind: 'loja', label: 'Mercado Livre — busca "engrenagem carretilha Caster 400" (kits "unha + engrenagem" 400/200)', url: 'https://lista.mercadolivre.com.br/engrenagem-carretilha-caster-400' },
  inference: { id: 'inference', kind: 'inferencia', label: 'Inferência de engenharia (não verificada)' },
};
