import { Aluno } from '../../../core/models/entidades.model';
import { Tcc } from '../../../core/models/tcc.model';
import { FiltrosTcc, SEM_SEMESTRE, contarTccs, filtrarTccs, ordenarTccs, planejarLote } from './tcc-lista';

function tcc(id: number, titulo: string, status: Tcc['status'], semestre: string | null): Tcc {
  return { id, titulo, status, semestre_letivo_defesa: semestre } as Tcc;
}

describe('ordenarTccs', () => {
  const lista = [
    tcc(1, 'Beta', '2', '2021/1'),
    tcc(2, 'Alfa', '0', '2023/2'),
    tcc(3, 'Gama', '1', null),
    tcc(4, 'Ômega', '0', '2023/2'),
  ];

  it('ordena por título respeitando acentos do português', () => {
    expect(ordenarTccs(lista, 'titulo').map((t) => t.titulo)).toEqual(['Alfa', 'Beta', 'Gama', 'Ômega']);
  });

  it('ordena por defesa mais recente, deixando os sem semestre por último', () => {
    expect(ordenarTccs(lista, 'recentes').map((t) => t.id)).toEqual([2, 4, 1, 3]);
  });

  it('ordena por status e depois por título', () => {
    expect(ordenarTccs(lista, 'status').map((t) => t.id)).toEqual([2, 4, 3, 1]);
  });

  it('não altera a lista original', () => {
    const copia = [...lista];
    ordenarTccs(lista, 'titulo');
    expect(lista).toEqual(copia);
  });
});

describe('planejarLote', () => {
  const lista = [tcc(1, 'A', '0', null), tcc(2, 'B', '2', null), tcc(3, 'C', '1', null)];

  it('só altera os que ainda não estão no status escolhido', () => {
    expect(planejarLote(lista, '2')).toEqual({ alterar: [1, 3], jaEstao: 1 });
  });

  it('não gera alterações quando todos já estão no status', () => {
    expect(planejarLote([lista[1]], '2')).toEqual({ alterar: [], jaEstao: 1 });
  });
});

describe('contarTccs', () => {
  it('usa singular e plural', () => {
    expect(contarTccs(1)).toBe('1 TCC');
    expect(contarTccs(4)).toBe('4 TCCs');
  });
});

describe('filtrarTccs', () => {
  const alunos = new Map<number, Aluno>([
    [1, { id: 1, nome: 'Ana', matricula: '1', curso: 10 }],
    [2, { id: 2, nome: 'Bruno', matricula: '2', curso: 20 }],
  ]);
  const vazio: FiltrosTcc = { tipo: '', semestre: '', idioma: '', aluno: NaN, orientador: NaN, curso: NaN };
  const item = (id: number, extra: Partial<Tcc>): Tcc =>
    ({ id, titulo: `T${id}`, tipo: 'MONOGRAFIA', idioma: 'PT', aluno: 1, orientador: 5, semestre_letivo_defesa: '2025/1', ...extra }) as Tcc;
  const lista = [
    item(1, {}),
    item(2, { tipo: 'ARTIGO', idioma: 'EN', aluno: 2, semestre_letivo_defesa: '2025/2' }),
    item(3, { idioma: 'EN', orientador: 6, semestre_letivo_defesa: null }),
    item(4, { aluno: 2, semestre_letivo_defesa: '' }),
  ];
  const ids = (filtros: Partial<FiltrosTcc>) => filtrarTccs(lista, { ...vazio, ...filtros }, alunos).map((t) => t.id);

  it('devolve tudo quando nenhum filtro está ativo', () => {
    expect(ids({})).toEqual([1, 2, 3, 4]);
  });

  it('filtra por tipo', () => {
    expect(ids({ tipo: 'ARTIGO' })).toEqual([2]);
  });

  it('filtra por semestre de defesa', () => {
    expect(ids({ semestre: '2025/1' })).toEqual([1]);
  });

  it('"sem semestre" pega os nulos e os vazios', () => {
    expect(ids({ semestre: SEM_SEMESTRE })).toEqual([3, 4]);
  });

  it('filtra por idioma', () => {
    expect(ids({ idioma: 'EN' })).toEqual([2, 3]);
  });

  it('filtra por aluno e por orientador', () => {
    expect(ids({ aluno: 2 })).toEqual([2, 4]);
    expect(ids({ orientador: 6 })).toEqual([3]);
  });

  it('filtra pelo curso do aluno autor', () => {
    expect(ids({ curso: 10 })).toEqual([1, 3]);
    expect(ids({ curso: 20 })).toEqual([2, 4]);
  });

  it('não inclui TCC cujo aluno não está nas referências quando há filtro de curso', () => {
    expect(filtrarTccs([item(9, { aluno: 99 })], { ...vazio, curso: 10 }, alunos)).toEqual([]);
  });

  it('combina os filtros', () => {
    expect(ids({ idioma: 'EN', curso: 10 })).toEqual([3]);
    expect(ids({ idioma: 'EN', curso: 20, tipo: 'ARTIGO', semestre: '2025/2' })).toEqual([2]);
    expect(ids({ idioma: 'PT', curso: 20, semestre: '2025/1' })).toEqual([]);
  });
});
