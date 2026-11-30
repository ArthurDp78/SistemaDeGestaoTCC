import { HttpErrorResponse } from '@angular/common/http';
import { mensagemDeErro } from './api-error';

describe('mensagemDeErro', () => {
  it('trata erro que não é de HTTP', () => {
    expect(mensagemDeErro(new Error('x'))).toBe('Ocorreu um erro inesperado.');
  });

  it('informa falta de conexão quando o status é 0', () => {
    const erro = new HttpErrorResponse({ status: 0 });
    expect(mensagemDeErro(erro)).toContain('Não foi possível conectar');
  });

  it('informa registro inexistente em 404', () => {
    expect(mensagemDeErro(new HttpErrorResponse({ status: 404 }))).toContain('não foi encontrado');
  });

  it('formata erros de validação do DRF por campo', () => {
    const erro = new HttpErrorResponse({
      status: 400,
      error: { titulo: ['Este campo é obrigatório.'], arquivo: ['Formato inválido.'] },
    });
    const msg = mensagemDeErro(erro);
    expect(msg).toContain('Título: Este campo é obrigatório.');
    expect(msg).toContain('Arquivo: Formato inválido.');
  });

  it('usa mensagem genérica em erros 5xx sem corpo', () => {
    expect(mensagemDeErro(new HttpErrorResponse({ status: 500 }))).toContain('servidor');
  });
});
