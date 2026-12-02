import { CampoEntidade } from './entidades.config';
import { genero, montarPayload } from './entidade-formulario';

const CAMPOS: CampoEntidade[] = [
  { campo: 'nome', rotulo: 'Nome', tipo: 'texto' },
  { campo: 'curso', rotulo: 'Curso', tipo: 'selecao' },
];

describe('montarPayload', () => {
  it('remove espaços dos textos e envia seleções como número', () => {
    expect(montarPayload(CAMPOS, { nome: '  Maria  ', curso: '3' })).toEqual({
      nome: 'Maria',
      curso: 3,
    });
  });

  it('ignora valores que não são campos da entidade', () => {
    expect(montarPayload(CAMPOS, { nome: 'Ana', curso: 1, extra: 'x' })).toEqual({
      nome: 'Ana',
      curso: 1,
    });
  });
});

describe('genero', () => {
  it('flexiona no feminino só quando configurado', () => {
    expect(genero({ feminino: true })).toBe('a');
    expect(genero({})).toBe('o');
  });
});
