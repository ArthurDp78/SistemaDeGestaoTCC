import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { NaoEncontrada } from './nao-encontrada';

describe('NaoEncontrada', () => {
  it('mostra o aviso 404 com atalhos de volta ao sistema', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(NaoEncontrada);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Esta página não está no acervo');
    expect([...el.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      '/tccs',
      '/dashboard',
    ]);
  });

  it('as rotas terminam com um curinga para endereços desconhecidos', () => {
    expect(routes[routes.length - 1].path).toBe('**');
  });
});
