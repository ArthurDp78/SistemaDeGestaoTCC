import { Tcc } from '../../core/models/tcc.model';
import {
  contarPapeis,
  contarPorStatus,
  idDaRota,
  papeisDoProfessor,
  rotuloDoPapel,
  tccsDoAluno,
} from './perfis';

/** TCC mínimo para os testes: só os campos que ligam pessoas ao trabalho e o status. */
const tcc = (p: Partial<Tcc>): Tcc =>
  ({
    aluno: 0,
    orientador: 0,
    coorientador: null,
    presidente: 0,
    primeiro_membro: 0,
    segundo_membro: 0,
    status: '0',
    ...p,
  }) as Tcc;

const TCCS = [
  // Ana (100) orienta e preside; Bruno (101) é 1º e 2º membro.
  tcc({ id: 1, aluno: 50, orientador: 100, presidente: 100, primeiro_membro: 101, segundo_membro: 101, status: '2' }),
  // Ana só coorienta.
  tcc({ id: 2, aluno: 51, orientador: 101, coorientador: 100, presidente: 101, status: '1' }),
  // Ana não participa.
  tcc({ id: 3, aluno: 51, orientador: 101, presidente: 101, primeiro_membro: 102, status: '1' }),
];

describe('papeisDoProfessor', () => {
  it('lista todos os papéis do professor no mesmo TCC (orientador e presidente)', () => {
    const participacoes = papeisDoProfessor(TCCS, 100);
    expect(participacoes.map((p) => p.tcc.id)).toEqual([1, 2]);
    expect(participacoes[0].papeis).toEqual(['orientador', 'presidente']);
  });

  it('reconhece o professor que só coorienta', () => {
    const [participacao] = papeisDoProfessor([TCCS[1]], 100);
    expect(participacao.papeis).toEqual(['coorientador']);
  });

  it('retorna vazio quando o professor não participa de nenhum TCC', () => {
    expect(papeisDoProfessor(TCCS, 999)).toEqual([]);
  });
});

describe('contarPapeis', () => {
  it('conta cada papel por TCC', () => {
    expect(contarPapeis(papeisDoProfessor(TCCS, 100))).toEqual({
      orientacoes: 1,
      coorientacoes: 1,
      presidencias: 1,
      membro: 0,
    });
  });

  it('conta uma vez o TCC em que o professor é 1º e 2º membro', () => {
    expect(contarPapeis(papeisDoProfessor(TCCS, 101))).toEqual({
      orientacoes: 2,
      coorientacoes: 0,
      presidencias: 2,
      membro: 1,
    });
  });
});

describe('rotuloDoPapel', () => {
  it('retorna o rótulo de exibição', () => {
    expect(rotuloDoPapel('presidente')).toBe('Presidente da banca');
  });
});

describe('contarPorStatus', () => {
  it('conta os TCCs de cada status, incluindo os zerados, na ordem padrão', () => {
    expect(contarPorStatus(TCCS).map((s) => [s.status, s.total])).toEqual([
      ['0', 0],
      ['1', 2],
      ['2', 1],
      ['3', 0],
    ]);
  });
});

describe('tccsDoAluno', () => {
  it('filtra os TCCs do aluno', () => {
    expect(tccsDoAluno(TCCS, 51).map((t) => t.id)).toEqual([2, 3]);
    expect(tccsDoAluno(TCCS, 999)).toEqual([]);
  });
});

describe('idDaRota', () => {
  it('aceita só inteiros positivos', () => {
    expect(idDaRota('7')).toBe(7);
    expect(idDaRota('abc')).toBeNull();
    expect(idDaRota('0')).toBeNull();
    expect(idDaRota('1.5')).toBeNull();
  });
});
