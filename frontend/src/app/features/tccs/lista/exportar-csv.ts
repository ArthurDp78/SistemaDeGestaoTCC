import { Tcc } from '../../../core/models/tcc.model';
import { Referencias, indexar } from '../../../core/services/referencias.service';

/** Separador de campos aceito pelo Excel configurado em português. */
const SEPARADOR = ';';
const QUEBRA_LINHA = '\r\n';
/** Marca de ordem de bytes: faz o Excel ler o arquivo como UTF-8 (acentos corretos). */
const BOM = '﻿';

export const CABECALHO_CSV = [
  'Título',
  'Aluno',
  'Matrícula',
  'Curso',
  'Orientador',
  'Coorientador',
  'Presidente',
  '1º membro',
  '2º membro',
  'Tipo',
  'Idioma',
  'Semestre de defesa',
  'Status',
  'Palavras-chave',
  'Tem PDF',
] as const;

/** Envolve o valor em aspas duplas, duplicando as aspas internas. */
const campo = (valor: string | null | undefined): string => `"${(valor ?? '').replace(/"/g, '""')}"`;

/**
 * Gera o conteúdo CSV (com BOM) da lista de TCCs, resolvendo os IDs de
 * aluno, curso e professores em nomes. IDs sem correspondência viram campo vazio.
 */
export function gerarCsv(tccs: readonly Tcc[], refs: Referencias): string {
  const alunos = indexar(refs.alunos);
  const professores = indexar(refs.professores);
  const cursos = indexar(refs.cursos);
  const professor = (id: number | null) => (id == null ? '' : professores.get(id)?.nome);

  const linhas = tccs.map((t) => {
    const aluno = alunos.get(t.aluno);
    return [
      t.titulo,
      aluno?.nome,
      aluno?.matricula,
      aluno ? cursos.get(aluno.curso)?.nome : '',
      professor(t.orientador),
      professor(t.coorientador),
      professor(t.presidente),
      professor(t.primeiro_membro),
      professor(t.segundo_membro),
      t.tipo_display,
      t.idioma_display,
      t.semestre_letivo_defesa,
      t.status_display,
      t.palavras_chave,
      t.arquivo ? 'Sim' : 'Não',
    ]
      .map(campo)
      .join(SEPARADOR);
  });

  return BOM + [CABECALHO_CSV.map(campo).join(SEPARADOR), ...linhas].join(QUEBRA_LINHA) + QUEBRA_LINHA;
}

/** Nome do arquivo no formato `tccs-AAAA-MM-DD.csv`, pela data local. */
export function nomeArquivoCsv(data: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `tccs-${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}.csv`;
}

/** Dispara o download do conteúdo CSV no navegador. */
export function baixarCsv(conteudo: string, nomeArquivo: string): void {
  const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  link.click();
  URL.revokeObjectURL(url);
}
