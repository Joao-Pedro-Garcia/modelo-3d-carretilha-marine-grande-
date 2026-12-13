/**
 * Gera docs/AUDITORIA-CASTER200-400.md a partir dos dados do projeto (fonte única de verdade).
 * Uso: npm run docs:auditoria
 */
import { writeFileSync } from 'node:fs';
import { PARTS } from '../src/data/components/parts';
import { STATUS_LABEL, UNIDENTIFIED_C200, provenanceOf } from '../src/data/components/provenance';
import { SOURCES } from '../src/data/references/sources';
import { DISASSEMBLY_STEPS } from '../src/data/disassembly-sequence/steps';

const esc = (t: string) => (t || '—').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const out: string[] = [];
out.push('# Auditoria técnica — Caster 200 3BI → Caster 400 3BI', '');
out.push('> Arquivo GERADO por `scripts/gerar-auditoria.ts` a partir de `src/data`. Não edite à mão: edite os dados e rode `npm run docs:auditoria`.', '');
out.push('## Contexto', '');
out.push('- A unidade do proprietário tem a barra de polegar **"CA400 3BiL"** (foto ref-07): é a versão **L — manivela à esquerda** da Caster 400 3BI. O modelo 3D já tem a manivela à esquerda.');
out.push('- As 5 capturas da **Caster 200 3BI** vêm de um vídeo de terceiros e servem **somente como referência de arquitetura**. Nenhuma peça da 200 foi ampliada para "virar" 400.');
out.push('- Nenhum manual, vista explodida ou vídeo de desmontagem da 400 foi encontrado. Dados de loja foram obtidos dos resumos de busca (as páginas não abriram neste ambiente).');
out.push('- Todas as medidas da cena são ilustrativas. Nenhum torque, tolerância, material não visível ou lubrificação foi informado.', '');
out.push('## Classes', '');
for (const k of ['A', 'B', 'C', 'D'] as const) {
  const n = PARTS.filter((p) => provenanceOf(p.id)?.status === k).length;
  out.push(`- **${STATUS_LABEL[k]}** — ${n} peças`);
}
out.push('', '## Resumo', '', '| # | Peça | Classe | Confiança | Diferença 200 × 400 | Alteração no modelo 3D |', '|---|---|---|---|---|---|');
for (const p of PARTS) {
  const v = provenanceOf(p.id)!;
  out.push(`| ${p.num} | ${esc(p.name)} | ${v.status} | N${p.confidence} | ${esc(v.diff)} | ${esc(v.change)} |`);
}
out.push('', '## Detalhe por peça', '');
const seen = new Set<object>();
for (const p of PARTS) {
  const v = provenanceOf(p.id)!;
  if (seen.has(v)) continue; // peças repetidas (parafusos) compartilham o registro
  seen.add(v);
  out.push(`### ${p.num} — ${p.name} (\`${p.id}\`)`, '');
  out.push(`- **Classe:** ${STATUS_LABEL[v.status]} · **Confiança:** N${p.confidence}`);
  out.push(`- **Função:** ${p.function}`);
  out.push(`- **1. Observado na Caster 200:** ${v.c200 || '—'}`);
  out.push(`- **2. Confirmado na 400:** ${v.c400 || '—'}`);
  out.push(`- **3. Documentação:** ${v.docs || '—'}`);
  out.push(`- **4. Inferência de engenharia:** ${v.inference || '—'}`);
  out.push(`- **Diferença:** ${v.diff}`);
  out.push(`- **Alteração no modelo 3D:** ${v.change}`);
  if (v.c200Photos?.length) out.push(`- **Fotos C200:** ${v.c200Photos.join(', ')}`);
  if (v.sources.length) out.push(`- **Fontes:** ${v.sources.map((s) => SOURCES[s]?.url ? `[${SOURCES[s].label}](${SOURCES[s].url})` : SOURCES[s]?.label ?? s).join('; ')}`);
  out.push('');
}
out.push('## Itens da C200 não identificados (não modelados)', '');
for (const u of UNIDENTIFIED_C200) out.push(`- **${u.item}** (${u.photos.join(', ')}) — ${u.note}`);
out.push('', '## Sequência de desmontagem adaptada', '', '| Etapa | Peças | Retirar antes | Conf. | Virtual |', '|---|---|---|---|---|');
for (const s of DISASSEMBLY_STEPS) out.push(`| ${s.id} — ${esc(s.title)} | ${s.parts.join(', ')} | ${s.blockedBy.join(', ') || '—'} | N${s.confidence} | ${s.virtual ? 'sim' : 'não'} |`);
out.push('', '## Fontes', '');
for (const s of Object.values(SOURCES)) out.push(`- ${s.url ? `[${s.label}](${s.url})` : s.label}`);
out.push('');
writeFileSync(new URL('../docs/AUDITORIA-CASTER200-400.md', import.meta.url), out.join('\n'));
console.log('docs/AUDITORIA-CASTER200-400.md gerado');
