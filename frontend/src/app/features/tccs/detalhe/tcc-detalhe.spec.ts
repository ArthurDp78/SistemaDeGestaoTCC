import { formatarDataImpressao } from './tcc-detalhe';

describe('formatarDataImpressao', () => {
  it('usa dia/mês/ano e hora com zeros à esquerda', () => {
    expect(formatarDataImpressao(new Date(2026, 2, 5, 9, 7))).toBe('05/03/2026 às 09:07');
  });
});
