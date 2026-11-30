import { paginar } from './paginacao';

describe('paginar', () => {
  const itens = Array.from({ length: 35 }, (_, i) => i + 1);

  it('retorna a primeira página', () => {
    expect(paginar(itens, 1, 15)).toEqual(itens.slice(0, 15));
  });

  it('retorna uma página parcial no final', () => {
    expect(paginar(itens, 3, 15)).toEqual([31, 32, 33, 34, 35]);
  });

  it('retorna vazio para página fora do intervalo', () => {
    expect(paginar(itens, 9, 15)).toEqual([]);
  });
});
