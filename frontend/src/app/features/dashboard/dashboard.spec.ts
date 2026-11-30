import { maiorEntrada } from './dashboard';

describe('maiorEntrada', () => {
  it('retorna a categoria com maior contagem', () => {
    expect(maiorEntrada({ A: 2, B: 9, C: 4 })).toEqual({ nome: 'B', valor: 9 });
  });

  it('retorna null para dicionário vazio', () => {
    expect(maiorEntrada({})).toBeNull();
  });
});
