import { Tcc } from '../../../core/models/tcc.model';
import { ordenarTccs } from './tcc-lista';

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
