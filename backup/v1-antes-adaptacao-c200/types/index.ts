/** Tipos centrais do simulador. Coordenadas da cena (unidades ILUSTRATIVAS, não medidas reais):
 *  +X = lado da manivela | -X = lado oposto (tampa "Caster")
 *  +Y = para cima (barra de polegar)  | -Y = pé de fixação na vara
 *  +Z = frente (guia de linha, ponta da vara) | -Z = traseira (usuário)
 */
export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];

/** Nível de confiança exigido pelo projeto. */
export type Confidence = 1 | 2 | 3;

export type GroupId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface GroupDef {
  id: GroupId;
  name: string;
  description: string;
}

/** Chave da geometria procedural usada até existir um GLB real. */
export type GeometryKey =
  | 'frame' | 'sidePlateHandle' | 'sidePlateOpposite' | 'oppositeCap' | 'foot' | 'thumbBar'
  | 'pillarTop' | 'pillarBottom' | 'pillarRear' | 'thumbScrew' | 'phillipsScrew'
  | 'clickerButton' | 'sideSelector'
  | 'spool' | 'spoolShaft'
  | 'handle' | 'handleKnob' | 'handleNut' | 'starDrag' | 'handleShaft' | 'mainGear' | 'pinion'
  | 'dragWasher' | 'castControl' | 'castWasher' | 'antiReverse'
  | 'centrifugalBrake' | 'worm' | 'wormTube' | 'wormGear' | 'carriage' | 'lineGuideWire' | 'pawlCap' | 'pawl'
  | 'bearing';

export interface PartDef {
  id: string;
  /** Identificação numérica exibida na interface e na bancada. */
  num: number;
  name: string;
  group: GroupId;
  confidence: Confidence;
  /** Justificativa do nível de confiança (evidência). */
  evidence: string;
  function: string;
  location: string;
  related: string[];
  geometry: GeometryKey;
  /** Parâmetros livres repassados ao gerador de geometria. */
  geoParams?: Record<string, number | string | boolean>;
  /** Pose original (montada). */
  home: { position: Vec3; rotation: Vec3 /* euler XYZ em graus */ };
  /** Deslocamento usado na vista explodida (multiplicado pelo fator 0..1). */
  explode: Vec3;
  /** Direção (unitária no espaço da cena) de retirada física da peça. */
  removalDir: Vec3;
  /** Distância de retirada na animação. */
  removalDist?: number;
  /** Rotação (graus) aplicada durante a retirada (ex.: desrosquear). Eixo = removalDir. */
  unscrewTurns?: number;
  /** Eixo local de simetria rotacional (o giro em torno dele não importa no encaixe). */
  symmetryAxis?: Vec3;
  /** Peça simétrica em ambos os sentidos do eixo (não existe "invertida"). */
  flipSymmetric?: boolean;
  /** Parte da estrutura externa (afetada pela transparência). */
  shell?: boolean;
  /** É um rolamento (para o realce de rolamentos). */
  bearing?: boolean;
  /** Peça que permanece fixa na estrutura nesta versão (não entra nas sequências). */
  structural?: boolean;
  /** Caminho opcional para um modelo GLB real em /public/models. Substitui a geometria procedural. */
  modelUrl?: string;
  /** Fotografias de referência (ids em data/references). */
  refPhotos?: string[];
}

export interface DisassemblyStep {
  id: string;
  title: string;
  /** Peças retiradas juntas nesta etapa. */
  parts: string[];
  /** Peças que precisam ter sido retiradas antes (dependências mecânicas). */
  blockedBy: string[];
  instructions: string;
  /** Explicação de encaixe para a etapa. */
  fitNotes: string;
  /** Confiança da sequência/dependência. */
  confidence: Confidence;
  /** Etapa de demonstração virtual: a ordem/peça não foi confirmada. */
  virtual?: boolean;
}

export type ConservationState = 'nao-avaliado' | 'bom' | 'desgaste' | 'oxidacao' | 'danificado' | 'substituir';

export interface PartState {
  /** Pose atual (sem a vista explodida). */
  position: Vec3;
  quaternion: Quat;
  installed: boolean;
  hidden: boolean;
  conservation: ConservationState;
  notes: string;
  removedAtStep: string | null;
  /** Instalada, mas exige verificação (peça provisória / etapa virtual). */
  needsCheck: boolean;
}

export type Mode = 'livre' | 'desmontagem' | 'montagem' | 'bancada' | 'registro';

export interface HistoryEntry {
  t: number;
  text: string;
}

export interface PhotoMeta {
  id: string;
  name: string;
  type: string;
  createdAt: number;
  stepId: string;
  partId: string;
  position: string;
  orientation: string;
  nearby: string;
  notes: string;
  /** true para as fotos de referência incluídas no projeto (somente leitura). */
  builtin?: boolean;
  url?: string;
}
