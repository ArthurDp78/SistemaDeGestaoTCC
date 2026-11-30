import { TAMANHO_MAXIMO_PDF, validarPdf } from './tcc-formulario';

describe('validarPdf', () => {
  it('aceita PDF pelo tipo MIME', () => {
    expect(validarPdf(new File(['x'], 'a.pdf', { type: 'application/pdf' }))).toBeNull();
  });

  it('aceita PDF pela extensão quando o tipo vem vazio', () => {
    expect(validarPdf(new File(['x'], 'RELATORIO.PDF'))).toBeNull();
  });

  it('rejeita arquivos que não são PDF', () => {
    expect(validarPdf(new File(['x'], 'foto.png', { type: 'image/png' }))).toContain('PDF');
  });

  it('rejeita PDF acima do limite de tamanho', () => {
    const grande = new File([new Uint8Array(TAMANHO_MAXIMO_PDF + 1)], 'grande.pdf', {
      type: 'application/pdf',
    });
    expect(validarPdf(grande)).toContain('20 MB');
  });
});
