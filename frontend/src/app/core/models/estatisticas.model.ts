export type Contagem = Record<string, number>;

export interface Estatisticas {
  total_geral: number;
  por_status: Contagem;
  por_tipo: Contagem;
  por_idioma: Contagem;
  por_semestre: Contagem;
  por_orientador: Contagem;
  por_coorientador: Contagem;
  por_curso: Contagem;
  por_departamento: Contagem;
  por_unidade_academica: Contagem;
}
