import { DISASSEMBLY_STEPS } from '../disassembly-sequence/steps';
import { PARTS } from '../components/parts';
import type { DisassemblyStep } from '../../types';

/** Etapa de montagem = etapa de desmontagem invertida. */
export interface AssemblyStep {
  id: string;
  sourceId: string;
  title: string;
  parts: string[];
  /** Peças que precisam estar instaladas antes (derivadas: quem eu bloqueava na desmontagem). */
  requires: string[];
  /** Peças que precisam estar FORA para que esta passe (o que me bloqueava na desmontagem). */
  mustBeOut: string[];
  confidence: 1 | 2 | 3;
  virtual?: boolean;
  instructions: string;
  fitNotes: string;
}

const stepOfPart: Record<string, DisassemblyStep> = {};
DISASSEMBLY_STEPS.forEach((s) => s.parts.forEach((p) => (stepOfPart[p] = s)));
export const STEP_OF_PART = stepOfPart;

/** Para instalar X, todas as peças Y cujo blockedBy contém X precisam já estar instaladas. */
export function installPrerequisites(partId: string): string[] {
  const res = new Set<string>();
  for (const s of DISASSEMBLY_STEPS) {
    if (s.blockedBy.includes(partId)) s.parts.forEach((p) => p !== partId && res.add(p));
  }
  return [...res];
}

/** Para instalar X, nada do que bloqueava X na desmontagem pode estar instalado (obstruiria o caminho). */
export function installObstructions(partId: string): string[] {
  const s = stepOfPart[partId];
  return s ? s.blockedBy.filter((b) => !s.parts.includes(b)) : [];
}

export const ASSEMBLY_STEPS: AssemblyStep[] = [...DISASSEMBLY_STEPS].reverse().map((s, i) => ({
  id: `M${String(i + 1).padStart(2, '0')}`,
  sourceId: s.id,
  title: s.title.replace(/^Retirar/, 'Instalar').replace(/^Soltar/, 'Apertar').replace(/^Retirar o/, 'Instalar o'),
  parts: s.parts,
  requires: [...new Set(s.parts.flatMap(installPrerequisites))].filter((p) => !s.parts.includes(p)),
  mustBeOut: [...new Set(s.parts.flatMap(installObstructions))],
  confidence: s.confidence,
  virtual: s.virtual,
  instructions: s.virtual
    ? 'DEMONSTRAÇÃO VIRTUAL — consulte as fotos da desmontagem real antes de instalar. ' + s.fitNotes
    : `Inverso da etapa ${s.id}. Use as fotos registradas na desmontagem para conferir orientação. ${s.fitNotes}`,
  fitNotes: s.fitNotes,
}));

/** Verificação de consistência das dependências (executada em desenvolvimento e na tela "Sobre"). */
import { provenanceOf } from '../components/provenance';

export function validateSequences(): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const s of DISASSEMBLY_STEPS) {
    for (const b of s.blockedBy) {
      if (!PARTS.find((p) => p.id === b)) errors.push(`${s.id}: dependência inexistente "${b}"`);
      else if (!seen.has(b)) errors.push(`${s.id}: depende de "${b}", que não é retirado antes`);
    }
    for (const p of s.parts) {
      if (!PARTS.find((x) => x.id === p)) errors.push(`${s.id}: peça inexistente "${p}"`);
      if (seen.has(p)) errors.push(`${s.id}: peça "${p}" retirada duas vezes`);
      seen.add(p);
    }
  }
  for (const p of PARTS) if (!p.structural && !seen.has(p.id)) errors.push(`Peça removível "${p.id}" fora da sequência`);
  for (const p of PARTS) if (!provenanceOf(p.id)) errors.push(`Peça "${p.id}" sem registro de procedência`);
  return errors;
}
