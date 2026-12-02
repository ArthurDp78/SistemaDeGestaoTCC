import { STATUS_OPCOES, StatusTcc, Tcc } from '../../core/models/tcc.model';

/** Campos do TCC que ligam um professor ao trabalho. */
export type PapelProfessor =
  | 'orientador'
  | 'coorientador'
  | 'presidente'
  | 'primeiro_membro'
  | 'segundo_membro';

/** Papéis na ordem de exibição, com o rótulo mostrado na tela. */
export const PAPEIS: { papel: PapelProfessor; rotulo: string }[] = [
  { papel: 'orientador', rotulo: 'Orientador(a)' },
  { papel: 'coorientador', rotulo: 'Coorientador(a)' },
  { papel: 'presidente', rotulo: 'Presidente da banca' },
  { papel: 'primeiro_membro', rotulo: '1º membro da banca' },
  { papel: 'segundo_membro', rotulo: '2º membro da banca' },
];

/** Um TCC e todos os papéis que o professor exerce nele. */
export interface Participacao {
  tcc: Tcc;
  papeis: PapelProfessor[];
}

/** Contagem de TCCs por papel, usada nos cartões do perfil do professor. */
export interface ContagemPapeis {
  orientacoes: number;
  coorientacoes: number;
  presidencias: number;
  /** TCCs em que é 1º ou 2º membro (contado uma vez por TCC). */
  membro: number;
}

/**
 * Para cada TCC em que o professor participa, lista os papéis dele.
 * Um professor pode acumular papéis no mesmo TCC (ex.: orientador e presidente);
 * TCCs em que ele não aparece ficam de fora.
 */
export function papeisDoProfessor(tccs: readonly Tcc[], idProfessor: number): Participacao[] {
  return tccs
    .map((tcc) => ({
      tcc,
      papeis: PAPEIS.map((p) => p.papel).filter((papel) => tcc[papel] === idProfessor),
    }))
    .filter((p) => p.papeis.length > 0);
}

/** Quantos TCCs o professor tem em cada papel. */
export function contarPapeis(participacoes: readonly Participacao[]): ContagemPapeis {
  const com = (...papeis: PapelProfessor[]) =>
    participacoes.filter((p) => p.papeis.some((papel) => papeis.includes(papel))).length;
  return {
    orientacoes: com('orientador'),
    coorientacoes: com('coorientador'),
    presidencias: com('presidente'),
    membro: com('primeiro_membro', 'segundo_membro'),
  };
}

/** Rótulo de exibição de um papel (ex.: `presidente` → "Presidente da banca"). */
export function rotuloDoPapel(papel: PapelProfessor): string {
  return PAPEIS.find((p) => p.papel === papel)?.rotulo ?? papel;
}

/** Quantidade de TCCs em cada status, na ordem de `STATUS_OPCOES` (inclui zeros). */
export function contarPorStatus(
  tccs: readonly Tcc[],
): { status: StatusTcc; rotulo: string; total: number }[] {
  return STATUS_OPCOES.map((o) => ({
    status: o.valor,
    rotulo: o.rotulo,
    total: tccs.filter((t) => t.status === o.valor).length,
  }));
}

/** TCCs de autoria do aluno. */
export function tccsDoAluno(tccs: readonly Tcc[], idAluno: number): Tcc[] {
  return tccs.filter((t) => t.aluno === idAluno);
}

/** Converte o parâmetro `:id` da rota em número; `null` se não for um inteiro positivo. */
export function idDaRota(id: string): number | null {
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}
