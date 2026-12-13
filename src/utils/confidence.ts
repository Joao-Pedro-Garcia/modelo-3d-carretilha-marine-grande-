import type { Confidence, ConservationState } from '../types';

export const CONF_LABEL: Record<Confidence, string> = {
  1: 'NÍVEL 1 — CONFIRMADO',
  2: 'NÍVEL 2 — PROVÁVEL',
  3: 'NÍVEL 3 — PROVISÓRIO',
};
export const CONF_SHORT: Record<Confidence, string> = { 1: 'N1', 2: 'N2', 3: 'N3' };
export const CONF_COLOR: Record<Confidence, string> = { 1: '#3fbf6a', 2: '#e0aa2a', 3: '#e0533f' };
export const CONF_HELP: Record<Confidence, string> = {
  1: 'Identificado em fotografia real da sua unidade.',
  2: 'Baseado em mecanismo equivalente; ainda não confirmado na sua unidade.',
  3: 'Geometria/posição ilustrativa. REPRESENTAÇÃO PROVISÓRIA — não usar como referência de montagem.',
};

export const CONSERVATION_LABEL: Record<ConservationState, string> = {
  'nao-avaliado': 'Não avaliado',
  bom: 'Bom estado',
  desgaste: 'Desgaste',
  oxidacao: 'Oxidação/corrosão',
  danificado: 'Danificado',
  substituir: 'Substituir',
};
