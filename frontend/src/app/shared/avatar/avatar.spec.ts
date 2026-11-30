import { corDoNome, iniciais } from './avatar';

describe('iniciais', () => {
  it('usa a primeira e a última palavra do nome', () => {
    expect(iniciais('Maria Clara Ferreira')).toBe('MF');
  });

  it('funciona com nome de uma palavra só', () => {
    expect(iniciais('Madonna')).toBe('M');
  });

  it('ignora espaços extras e retorna "?" para nome vazio', () => {
    expect(iniciais('  ana   lima ')).toBe('AL');
    expect(iniciais('   ')).toBe('?');
  });
});

describe('corDoNome', () => {
  it('é estável para o mesmo nome e fica entre 1 e 6', () => {
    const cor = corDoNome('João Pedro Costa');
    expect(corDoNome('João Pedro Costa')).toBe(cor);
    expect(cor).toBeGreaterThanOrEqual(1);
    expect(cor).toBeLessThanOrEqual(6);
  });
});
