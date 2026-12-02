import { HttpErrorResponse } from '@angular/common/http';

const ROTULOS: Record<string, string> = {
  titulo: 'Título',
  resumo: 'Resumo',
  palavras_chave: 'Palavras-chave',
  tipo: 'Tipo',
  idioma: 'Idioma',
  aluno: 'Aluno',
  orientador: 'Orientador',
  coorientador: 'Coorientador',
  presidente: 'Presidente',
  primeiro_membro: '1º membro',
  segundo_membro: '2º membro',
  semestre_letivo_defesa: 'Semestre da defesa',
  status: 'Status',
  arquivo: 'Arquivo',
  nome: 'Nome',
  sigla: 'Sigla',
  codigo: 'Código',
  matricula: 'Matrícula',
  curso: 'Curso',
  departamento: 'Departamento',
  unidade_academica: 'Unidade acadêmica',
  non_field_errors: 'Erro',
  detail: 'Erro',
};

/**
 * Converte um erro de HTTP (inclusive o formato `{campo: ["msg"]}` do Django
 * REST Framework) em uma mensagem legível para o usuário.
 */
export function mensagemDeErro(erro: unknown): string {
  if (!(erro instanceof HttpErrorResponse)) {
    return 'Ocorreu um erro inesperado.';
  }
  if (erro.status === 0) {
    return 'Não foi possível conectar ao servidor. Verifique se o backend está em execução.';
  }
  if (erro.status === 404) {
    return 'O registro solicitado não foi encontrado.';
  }
  const corpo: unknown = erro.error;
  if (corpo && typeof corpo === 'object') {
    const partes = Object.entries(corpo as Record<string, unknown>).map(([campo, valor]) => {
      const texto = Array.isArray(valor) ? valor.join(' ') : String(valor);
      return `${ROTULOS[campo] ?? campo}: ${texto}`;
    });
    if (partes.length) {
      return partes.join(' | ');
    }
  }
  if (erro.status >= 500) {
    return 'O servidor encontrou um problema. Tente novamente em instantes.';
  }
  return 'Não foi possível concluir a operação.';
}
