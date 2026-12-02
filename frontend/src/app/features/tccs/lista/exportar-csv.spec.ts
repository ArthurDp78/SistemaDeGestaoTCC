import { Tcc } from '../../../core/models/tcc.model';
import { Referencias } from '../../../core/services/referencias.service';
import { gerarCsv, nomeArquivoCsv } from './exportar-csv';

const refs: Referencias = {
  alunos: [{ id: 1, nome: 'Ana Souza', matricula: '202010001', curso: 7 }],
  professores: [
    { id: 10, nome: 'Prof. Carlos', departamento: 1 },
    { id: 11, nome: 'Profa. Beatriz', departamento: 1 },
    { id: 12, nome: 'Prof. Diego', departamento: 1 },
    { id: 13, nome: 'Profa. Elisa', departamento: 1 },
  ],
  cursos: [{ id: 7, nome: 'Ciência da Computação', sigla: 'CC', codigo: 'G001' }],
  departamentos: [],
  unidades: [],
};

function tcc(extra: Partial<Tcc> = {}): Tcc {
  return {
    id: 1,
    titulo: 'Redes neurais',
    resumo: '',
    palavras_chave: 'IA, redes',
    tipo: 'MONOGRAFIA',
    idioma: 'PT',
    aluno: 1,
    orientador: 10,
    coorientador: 11,
    presidente: 10,
    primeiro_membro: 12,
    segundo_membro: 13,
    semestre_letivo_defesa: '2025/2',
    status: '2',
    arquivo: 'http://exemplo/tcc.pdf',
    status_display: 'Aprovado',
    tipo_display: 'Monografia',
    idioma_display: 'Português',
    ...extra,
  };
}

/** Linhas do CSV, sem o BOM e sem a linha vazia final. */
const linhas = (csv: string) => csv.slice(1).split('\r\n').filter(Boolean);

describe('gerarCsv', () => {
  it('começa com o BOM e traz o cabeçalho entre aspas separado por ";"', () => {
    const csv = gerarCsv([], refs);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(linhas(csv)).toEqual([
      '"Título";"Aluno";"Matrícula";"Curso";"Orientador";"Coorientador";"Presidente";' +
        '"1º membro";"2º membro";"Tipo";"Idioma";"Semestre de defesa";"Status";"Palavras-chave";"Tem PDF"',
    ]);
  });

  it('usa "\\r\\n" como quebra de linha', () => {
    const csv = gerarCsv([tcc()], refs);
    expect(csv.match(/\r\n/g)?.length).toBe(2);
    expect(csv.replace(/\r\n/g, '')).not.toContain('\n');
  });

  it('resolve os nomes pelos IDs e usa os campos *_display', () => {
    expect(linhas(gerarCsv([tcc()], refs))[1]).toBe(
      '"Redes neurais";"Ana Souza";"202010001";"Ciência da Computação";"Prof. Carlos";' +
        '"Profa. Beatriz";"Prof. Carlos";"Prof. Diego";"Profa. Elisa";"Monografia";"Português";' +
        '"2025/2";"Aprovado";"IA, redes";"Sim"',
    );
  });

  it('escapa aspas e mantém ponto e vírgula dentro do título', () => {
    const csv = gerarCsv([tcc({ titulo: 'Um "estudo"; parte 1' })], refs);
    expect(linhas(csv)[1].startsWith('"Um ""estudo""; parte 1";"Ana Souza";')).toBe(true);
  });

  it('deixa o coorientador vazio quando é nulo', () => {
    const colunas = linhas(gerarCsv([tcc({ coorientador: null })], refs))[1].split(';');
    expect(colunas[5]).toBe('""');
  });

  it('marca "Não" quando não há PDF e deixa vazio o semestre ausente', () => {
    const colunas = linhas(gerarCsv([tcc({ arquivo: null, semestre_letivo_defesa: null })], refs))[1].split(';');
    expect(colunas[11]).toBe('""');
    expect(colunas[14]).toBe('"Não"');
  });
});

describe('nomeArquivoCsv', () => {
  it('usa o formato tccs-AAAA-MM-DD.csv com zeros à esquerda', () => {
    expect(nomeArquivoCsv(new Date(2026, 0, 5))).toBe('tccs-2026-01-05.csv');
  });
});
