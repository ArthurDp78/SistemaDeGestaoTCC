import { Tcc } from '../../core/models/tcc.model';
import { Referencias } from '../../core/services/referencias.service';
import {
  Contexto,
  ENTIDADES,
  descreverImpacto,
  tccsDosAlunos,
  tccsDosProfessores,
} from './entidades.config';

/** TCC mínimo para os testes: só os campos que ligam pessoas ao trabalho. */
const tcc = (p: Partial<Tcc>): Tcc =>
  ({
    aluno: 0,
    orientador: 0,
    coorientador: null,
    presidente: 0,
    primeiro_membro: 0,
    segundo_membro: 0,
    ...p,
  }) as Tcc;

const REFS: Referencias = {
  unidades: [{ id: 1, nome: 'Instituto de Exatas', sigla: 'ICET' }],
  departamentos: [
    { id: 10, nome: 'Computação', sigla: 'DCC', unidade_academica: 1 },
    { id: 11, nome: 'Estatística', sigla: 'DES', unidade_academica: 1 },
  ],
  professores: [
    { id: 100, nome: 'Ana', departamento: 10 },
    { id: 101, nome: 'Bruno', departamento: 11 },
  ],
  cursos: [{ id: 5, nome: 'Sistemas de Informação', sigla: 'SI', codigo: 'G010' }],
  alunos: [
    { id: 50, nome: 'Carla', matricula: '1', curso: 5 },
    { id: 51, nome: 'Davi', matricula: '2', curso: 5 },
  ],
};

const TCCS = [
  tcc({ aluno: 50, orientador: 100, presidente: 100, primeiro_membro: 101, segundo_membro: 101 }),
  tcc({ aluno: 51, orientador: 101, presidente: 101, primeiro_membro: 101, segundo_membro: 101 }),
  // Ana só coorienta: o backend usa SET_NULL, então este TCC não é apagado com ela.
  tcc({ aluno: 51, orientador: 101, coorientador: 100, presidente: 101 }),
];

const CTX: Contexto = { refs: REFS, tccs: TCCS };

describe('tccsDosAlunos / tccsDosProfessores', () => {
  it('conta os TCCs dos alunos informados', () => {
    expect(tccsDosAlunos(TCCS, new Set([51]))).toBe(2);
  });

  it('conta orientação e banca, mas não coorientação', () => {
    expect(tccsDosProfessores(TCCS, new Set([100]))).toBe(1);
    expect(tccsDosProfessores(TCCS, new Set([101]))).toBe(3);
  });
});

describe('impactoExclusao', () => {
  it('curso: apaga os alunos do curso e os TCCs deles', () => {
    expect(ENTIDADES.cursos.impactoExclusao(REFS.cursos[0], CTX)).toEqual({ alunos: 2, tccs: 3 });
  });

  it('departamento: apaga os professores e os TCCs em que participam', () => {
    expect(ENTIDADES.departamentos.impactoExclusao(REFS.departamentos[0], CTX)).toEqual({
      professores: 1,
      tccs: 1,
    });
  });

  it('unidade: apaga departamentos, professores e TCCs em cascata', () => {
    expect(ENTIDADES['unidades-academicas'].impactoExclusao(REFS.unidades[0], CTX)).toEqual({
      departamentos: 2,
      professores: 2,
      tccs: 3,
    });
  });
});

describe('perfil da coluna Nome', () => {
  it('aponta para o perfil de alunos e professores', () => {
    expect(ENTIDADES.alunos.colunas[0].perfil?.(REFS.alunos[0])).toEqual(['/alunos', 50]);
    expect(ENTIDADES.professores.colunas[0].perfil?.(REFS.professores[0])).toEqual([
      '/professores',
      100,
    ]);
  });

  it('não existe nas demais entidades', () => {
    expect(ENTIDADES.cursos.colunas[0].perfil).toBeUndefined();
  });
});

describe('descreverImpacto', () => {
  it('junta as partes com vírgula e "e", no singular ou plural', () => {
    expect(descreverImpacto({ departamentos: 1, professores: 2, tccs: 5 })).toBe(
      '1 departamento, 2 professores e 5 TCCs',
    );
    expect(descreverImpacto({ tccs: 1 })).toBe('1 TCC');
  });

  it('retorna vazio quando nada mais será apagado', () => {
    expect(descreverImpacto({ alunos: 0, tccs: 0 })).toBe('');
  });
});
