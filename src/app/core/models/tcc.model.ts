export type StatusTcc = '0' | '1' | '2' | '3';
export type TipoTcc = 'MONOGRAFIA' | 'RELATORIO_ESTAGIO' | 'RELATORIO_TECNICO' | 'ARTIGO';
export type IdiomaTcc = 'PT' | 'EN';

export interface Opcao<T extends string = string> {
  valor: T;
  rotulo: string;
}

export const STATUS_OPCOES: Opcao<StatusTcc>[] = [
  { valor: '0', rotulo: 'Em Elaboração' },
  { valor: '1', rotulo: 'Enviado' },
  { valor: '2', rotulo: 'Aprovado' },
  { valor: '3', rotulo: 'Reprovado' },
];

export const TIPO_OPCOES: Opcao<TipoTcc>[] = [
  { valor: 'MONOGRAFIA', rotulo: 'Monografia' },
  { valor: 'RELATORIO_ESTAGIO', rotulo: 'Relatório de Estágio' },
  { valor: 'RELATORIO_TECNICO', rotulo: 'Relatório Técnico' },
  { valor: 'ARTIGO', rotulo: 'Artigo' },
];

export const IDIOMA_OPCOES: Opcao<IdiomaTcc>[] = [
  { valor: 'PT', rotulo: 'Português' },
  { valor: 'EN', rotulo: 'Inglês' },
];

/** Semestres aceitos pelo backend (choices de `semestre_letivo_defesa`). */
export const SEMESTRE_OPCOES: Opcao[] = [
  '2020/1', '2020/2', '2021/1', '2021/2', '2022/1', '2022/2', '2023/1',
  '2023/2', '2024/1', '2024/2', '2025/1', '2025/2', '2026/1',
].map((s) => ({ valor: s, rotulo: s }));

export interface Tcc {
  id: number;
  titulo: string;
  resumo: string;
  palavras_chave: string;
  tipo: TipoTcc;
  idioma: IdiomaTcc;
  aluno: number;
  orientador: number;
  coorientador: number | null;
  presidente: number;
  primeiro_membro: number;
  segundo_membro: number;
  semestre_letivo_defesa: string | null;
  status: StatusTcc;
  /** URL absoluta do PDF ou `null` quando não houver arquivo. */
  arquivo: string | null;
  status_display: string;
  tipo_display: string;
  idioma_display: string;
}

/** Campos editáveis de um TCC, no formato aceito pelo backend. */
export interface TccPayload {
  titulo: string;
  resumo: string;
  palavras_chave: string;
  tipo: TipoTcc;
  idioma: IdiomaTcc;
  aluno: number;
  orientador: number;
  coorientador: number | null;
  presidente: number;
  primeiro_membro: number;
  segundo_membro: number;
  semestre_letivo_defesa: string | null;
  status: StatusTcc;
}
